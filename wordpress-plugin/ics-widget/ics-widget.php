<?php
/**
 * Plugin Name:       Instant Chat Support – AI Chatbot
 * Plugin URI:        https://www.instantchatsupport.com/integrations/wordpress
 * Description:       Add an AI chatbot to WordPress. Answers come from your own pages. Messages are sent to Instant Chat Support (instantchatsupport.com); you need an account there. No credit link is added to your site.
 * Version:           1.3.0
 * Author:            Instant Chat Support
 * Author URI:        https://www.instantchatsupport.com
 * Requires at least: 5.0
 * Requires PHP:      7.4
 * License:           GPL v2 or later
 * License URI:       https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain:       ics-widget
 */

if (!defined('ABSPATH')) {
    exit;
}

define('ICS_VERSION', '1.3.0');
define('ICS_DEFAULT_SERVICE_URL', 'https://www.instantchatsupport.com');
define('ICS_ROLE', 'ics_order_assistant');
define('ICS_ROLE_VERSION', '1');

/**
 * Loads the Instant Chat Support widget and tells the service when pages change.
 * Options (all removed by uninstall.php): ICS_chatbot_id, ICS_api_url, ICS_enabled,
 * ICS_woo_consumer_secret, ICS_role_version. Also adds the "ICS order assistant" role.
 */
class ICS_Widget {

    public function __construct() {
        register_activation_hook(__FILE__, array($this, 'activate'));
        add_action('plugins_loaded', array($this, 'init'));
    }

    public function activate() {
        if (!get_option('ICS_chatbot_id')) {
            add_option('ICS_chatbot_id', '');
        }
        if (!get_option('ICS_api_url')) {
            add_option('ICS_api_url', ICS_DEFAULT_SERVICE_URL);
        }
        if (get_option('ICS_enabled', null) === null) {
            add_option('ICS_enabled', true);
        }
        self::ensure_role();
    }

    /**
     * A role for the WordPress user whose Application Password Instant Chat Support
     * uses. It can read products and read and edit orders (status, shipping address,
     * order fields, private notes). It cannot create or delete orders, issue refunds,
     * touch products, customers, coupons, settings or plugins.
     */
    public static function ensure_role() {
        if (get_option('ICS_role_version') === ICS_ROLE_VERSION && get_role(ICS_ROLE)) {
            return;
        }
        remove_role(ICS_ROLE);
        add_role(ICS_ROLE, __('ICS order assistant', 'ics-widget'), array(
            'read'                       => true,
            'read_product'               => true,
            'read_private_products'      => true,
            'read_shop_order'            => true,
            'read_private_shop_orders'   => true,
            'edit_shop_order'            => true,
            'edit_shop_orders'           => true,
            'edit_others_shop_orders'    => true,
            'edit_published_shop_orders' => true,
            'edit_private_shop_orders'   => true,
        ));
        update_option('ICS_role_version', ICS_ROLE_VERSION, false);
    }

    public function init() {
        add_action('admin_menu', array($this, 'add_admin_menu'));
        add_action('admin_init', array($this, 'register_settings'));
        // Plugin updates do not run the activation hook; keep the role current.
        add_action('admin_init', array('ICS_Widget', 'ensure_role'));
        add_filter('plugin_action_links_' . plugin_basename(__FILE__), array($this, 'add_settings_link'));

        // Public pages: a tiny inline loader. widget.js itself is fetched only after the
        // page has loaded and the browser is idle, or on the visitor's first interaction.
        add_action('wp_enqueue_scripts', array($this, 'enqueue_widget'));

        // Keep the chatbot's knowledge in step with the site.
        add_action('transition_post_status', array($this, 'notify_content_changed'), 10, 3);
        add_action('before_delete_post', array($this, 'notify_content_deleted'), 10, 1);
    }

    private function service_url() {
        $url = get_option('ICS_api_url', ICS_DEFAULT_SERVICE_URL);
        $url = is_string($url) ? trim($url) : '';
        if ($url === '' || strpos($url, 'https://') !== 0) {
            $url = ICS_DEFAULT_SERVICE_URL;
        }
        return untrailingslashit($url);
    }

    /* ------------------------------------------------------------------ */
    /* Sync on publish                                                     */
    /* ------------------------------------------------------------------ */

    /**
     * Non-blocking ping after a publish, update or unpublish of a public page,
     * post or product. Only the page's public URL is sent; the service reads the
     * page itself, the same way a visitor's browser would.
     */
    public function notify_content_changed($new_status, $old_status, $post) {
        if (wp_is_post_revision($post) || wp_is_post_autosave($post)) {
            return;
        }
        if (!is_post_type_viewable(get_post_type($post))) {
            return;
        }
        if ($new_status === 'publish') {
            $this->ping($post, 'publish');
        } elseif ($old_status === 'publish') {
            // Moved to draft, private or trash: the service removes it once the URL no longer loads.
            $this->ping($post, 'unpublish');
        }
    }

    public function notify_content_deleted($post_id) {
        $post = get_post($post_id);
        if ($post && $post->post_status === 'publish' && is_post_type_viewable(get_post_type($post))) {
            $this->ping($post, 'unpublish');
        }
    }

    private function ping($post, $event) {
        $chatbot_id = get_option('ICS_chatbot_id');
        $permalink = get_permalink($post);
        if (empty($chatbot_id) || empty($permalink)) {
            return;
        }
        wp_remote_post($this->service_url() . '/api/public/knowledge-refresh', array(
            'blocking' => false,
            'timeout'  => 2,
            'headers'  => array('Content-Type' => 'application/json'),
            'body'     => wp_json_encode(array(
                'chatbotId' => $chatbot_id,
                'url'       => $permalink,
                'event'     => $event,
            )),
        ));
    }

    /* ------------------------------------------------------------------ */
    /* Settings                                                            */
    /* ------------------------------------------------------------------ */

    public function add_admin_menu() {
        add_options_page(
            __('Instant Chat Support', 'ics-widget'),
            __('Instant Chat Support', 'ics-widget'),
            'manage_options',
            'ics-settings',
            array($this, 'settings_page')
        );
    }

    public function register_settings() {
        register_setting('ICS_settings', 'ICS_chatbot_id', array(
            'type'              => 'string',
            'sanitize_callback' => array($this, 'sanitize_chatbot_id'),
            'default'           => '',
        ));
        register_setting('ICS_settings', 'ICS_api_url', array(
            'type'              => 'string',
            'sanitize_callback' => array($this, 'sanitize_service_url'),
            'default'           => ICS_DEFAULT_SERVICE_URL,
        ));
        register_setting('ICS_settings', 'ICS_enabled', array(
            'type'              => 'boolean',
            'sanitize_callback' => 'rest_sanitize_boolean',
            'default'           => true,
        ));
        register_setting('ICS_settings', 'ICS_woo_consumer_secret', array(
            'type'              => 'string',
            'sanitize_callback' => array($this, 'sanitize_consumer_secret'),
            'default'           => '',
        ));
    }

    public function sanitize_chatbot_id($value) {
        $value = is_string($value) ? trim($value) : '';
        return preg_match('/^[A-Za-z0-9_-]{1,64}$/', $value) ? $value : '';
    }

    public function sanitize_service_url($value) {
        $value = esc_url_raw(is_string($value) ? trim($value) : '', array('https'));
        return $value !== '' ? untrailingslashit($value) : ICS_DEFAULT_SERVICE_URL;
    }

    /** Keeps the saved consumer secret when the password field is left blank. */
    public function sanitize_consumer_secret($value) {
        $value = is_string($value) ? trim($value) : '';
        if ($value === '') {
            $current = get_option('ICS_woo_consumer_secret', '');
            return is_string($current) ? $current : '';
        }
        return $value;
    }

    public function add_settings_link($links) {
        $settings_link = '<a href="' . esc_url(admin_url('options-general.php?page=ics-settings')) . '">' . esc_html__('Settings', 'ics-widget') . '</a>';
        array_unshift($links, $settings_link);
        return $links;
    }

    public function settings_page() {
        if (!current_user_can('manage_options')) {
            return;
        }
        $service    = $this->service_url();
        $chatbot_id = get_option('ICS_chatbot_id');
        ?>
        <div class="wrap">
            <h1><?php echo esc_html(get_admin_page_title()); ?></h1>

            <p>
                <?php esc_html_e('Paste your chatbot ID and save. There is no API key to set up: the assistant runs on Instant Chat Support.', 'ics-widget'); ?>
                <a href="<?php echo esc_url($service . '/register'); ?>" target="_blank" rel="noopener noreferrer"><?php esc_html_e('Create a free account', 'ics-widget'); ?></a>
            </p>

            <form action="options.php" method="post">
                <?php settings_fields('ICS_settings'); ?>
                <table class="form-table" role="presentation">
                    <tbody>
                        <tr>
                            <th scope="row"><label for="ICS_chatbot_id"><?php esc_html_e('Chatbot ID', 'ics-widget'); ?></label></th>
                            <td>
                                <input type="text" id="ICS_chatbot_id" name="ICS_chatbot_id" class="regular-text"
                                    value="<?php echo esc_attr($chatbot_id); ?>" autocomplete="off" />
                                <p class="description">
                                    <a href="<?php echo esc_url($service . '/dashboard/integrations'); ?>" target="_blank" rel="noopener noreferrer"><?php esc_html_e('Find your chatbot ID', 'ics-widget'); ?></a>
                                    <?php esc_html_e('(Install & integrations in your dashboard).', 'ics-widget'); ?>
                                </p>
                            </td>
                        </tr>
                        <tr>
                            <th scope="row"><?php esc_html_e('Show the chat', 'ics-widget'); ?></th>
                            <td>
                                <label for="ICS_enabled">
                                    <input type="checkbox" id="ICS_enabled" name="ICS_enabled" value="1" <?php checked((bool) get_option('ICS_enabled', true)); ?> />
                                    <?php esc_html_e('Show the chat button on my site', 'ics-widget'); ?>
                                </label>
                            </td>
                        </tr>
                        <tr>
                            <th scope="row"><label for="ICS_woo_consumer_secret"><?php esc_html_e('WooCommerce consumer secret (optional)', 'ics-widget'); ?></label></th>
                            <td>
                                <input type="password" id="ICS_woo_consumer_secret" name="ICS_woo_consumer_secret" value="" class="regular-text" autocomplete="new-password" />
                                <p class="description">
                                    <?php
                                    $secret_saved = get_option('ICS_woo_consumer_secret');
                                    if (is_string($secret_saved) && $secret_saved !== '') {
                                        esc_html_e('A secret is saved. Leave this blank to keep it. Logged-in customers can look up their own orders without typing a PIN.', 'ics-widget');
                                    } else {
                                        esc_html_e('Only for WooCommerce stores. Paste the same REST consumer secret you saved in Instant Chat Support. It signs a short-lived token so a logged-in customer can see their own orders. It never leaves this site.', 'ics-widget');
                                    }
                                    ?>
                                </p>
                            </td>
                        </tr>
                    </tbody>
                </table>

                <details style="margin: 8px 0 16px;">
                    <summary><?php esc_html_e('Advanced', 'ics-widget'); ?></summary>
                    <table class="form-table" role="presentation">
                        <tbody>
                            <tr>
                                <th scope="row"><label for="ICS_api_url"><?php esc_html_e('Service address', 'ics-widget'); ?></label></th>
                                <td>
                                    <input type="url" id="ICS_api_url" name="ICS_api_url" class="regular-text" value="<?php echo esc_attr($service); ?>" />
                                    <p class="description"><?php esc_html_e('Leave as it is unless Instant Chat Support gave you a different address. Must start with https://', 'ics-widget'); ?></p>
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </details>

                <?php submit_button(__('Save', 'ics-widget')); ?>
            </form>

            <div class="card" style="max-width: 800px;">
                <h2><?php esc_html_e('Store connection user', 'ics-widget'); ?></h2>
                <p><?php esc_html_e('For order look-ups (and store actions, if your shop is in the pilot), create a separate WordPress user with the "ICS order assistant" role, then create an Application Password for it under Users → Profile. That role can read products and read and edit orders, nothing else.', 'ics-widget'); ?></p>
            </div>

            <div class="card" style="max-width: 800px;">
                <h2><?php esc_html_e('What happens when you publish', 'ics-widget'); ?></h2>
                <p><?php esc_html_e('When you publish, update or remove a page, post or product, the plugin sends its public address to Instant Chat Support so the chatbot re-reads it. New pages are added only if you switch that on in your Instant Chat Support dashboard.', 'ics-widget'); ?></p>
            </div>
        </div>
        <?php
    }

    /* ------------------------------------------------------------------ */
    /* Public site                                                         */
    /* ------------------------------------------------------------------ */

    public function enqueue_widget() {
        if (!get_option('ICS_enabled', true)) {
            return;
        }
        $chatbot_id = get_option('ICS_chatbot_id');
        if (empty($chatbot_id)) {
            return;
        }

        $config = array(
            'src'       => $this->service_url() . '/widget.js?v=' . rawurlencode(ICS_VERSION),
            'chatbotId' => $chatbot_id,
        );
        $visitor_token = $this->visitor_token($chatbot_id);

        $loader = 'window.ICS_WP=' . wp_json_encode($config) . ';'
            . ($visitor_token !== '' ? 'window.ICS_WOO_VISITOR=' . wp_json_encode($visitor_token) . ';' : '')
            . '(function(){var done=false,ev=["pointerdown","keydown","touchstart","scroll"];'
            . 'function load(){if(done)return;done=true;ev.forEach(function(e){window.removeEventListener(e,load,{passive:true});});'
            . 'var s=document.createElement("script");s.src=window.ICS_WP.src;s.async=true;'
            . 's.setAttribute("data-chatbot-id",window.ICS_WP.chatbotId);document.body.appendChild(s);}'
            . 'ev.forEach(function(e){window.addEventListener(e,load,{passive:true,once:true});});'
            . 'function idle(){if("requestIdleCallback" in window){requestIdleCallback(load,{timeout:4000});}else{setTimeout(load,2500);}}'
            . 'if(document.readyState==="complete"){idle();}else{window.addEventListener("load",idle);}})();';

        wp_register_script('ics-widget-loader', false, array(), ICS_VERSION, true);
        wp_enqueue_script('ics-widget-loader');
        wp_add_inline_script('ics-widget-loader', $loader);
    }

    /**
     * HMAC token for a logged-in customer. Matches lib/woo-verify.ts.
     * Payload key order is chatbotId, email, exp. exp is unix seconds, 10 minutes ahead.
     */
    private function visitor_token($chatbot_id) {
        $secret = get_option('ICS_woo_consumer_secret');
        if (!is_string($secret) || $secret === '' || !is_user_logged_in()) {
            return '';
        }

        $user = wp_get_current_user();
        $email = is_string($user->user_email) ? $user->user_email : '';
        if (class_exists('WC_Customer')) {
            $customer = new WC_Customer($user->ID);
            $billing = $customer->get_billing_email();
            if (is_string($billing) && $billing !== '') {
                $email = $billing;
            }
        }
        $email = strtolower(trim($email));
        if ($email === '' || !is_email($email)) {
            return '';
        }

        $payload = rtrim(strtr(base64_encode(wp_json_encode(array(
            'chatbotId' => $chatbot_id,
            'email'     => $email,
            'exp'       => time() + 600,
        ))), '+/', '-_'), '=');
        $sig = rtrim(strtr(base64_encode(hash_hmac('sha256', $payload, $secret, true)), '+/', '-_'), '=');
        return $payload . '.' . $sig;
    }
}

new ICS_Widget();
