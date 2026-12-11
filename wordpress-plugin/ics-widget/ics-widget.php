<?php
/**
 * Plugin Name: Instant Chat Support – AI Chatbot
 * Description: Add an AI chatbot to WordPress. Messages are sent to Instant Chat Support (instantchatsupport.com). You need an account there. No credit link is added to the public site.
 * Version: 1.2.0
 * Author: Instant Chat Support
 * Requires at least: 5.0
 * Requires PHP: 7.4
 * License: GPL v2 or later
 * License URI: https://www.gnu.org/licenses/gpl-2.0.html
 */

// Exit if accessed directly
if (!defined('ABSPATH')) {
    exit;
}

// Define plugin constants
define('ICS_VERSION', '1.2.0');
define('ICS_PLUGIN_DIR', plugin_dir_path(__FILE__));
define('ICS_PLUGIN_URL', plugin_dir_url(__FILE__));

/**
 * Main ICS Widget Class
 */
class ICS_Widget {
    
    /**
     * Constructor
     */
    public function __construct() {
        // Register activation hook
        register_activation_hook(__FILE__, array($this, 'activate'));
        
        // Register deactivation hook
        register_deactivation_hook(__FILE__, array($this, 'deactivate'));
        
        // Initialize plugin
        add_action('plugins_loaded', array($this, 'init'));
    }
    
    /**
     * Plugin activation
     */
    public function activate() {
        // Set default options
        if (!get_option('ICS_chatbot_id')) {
            add_option('ICS_chatbot_id', '');
        }
        if (!get_option('ICS_api_url')) {
            add_option('ICS_api_url', 'https://your-app.com');
        }
        if (!get_option('ICS_enabled')) {
            add_option('ICS_enabled', true);
        }
    }
    
    /**
     * Plugin deactivation
     */
    public function deactivate() {
        // Clean up if needed
    }
    
    /**
     * Initialize plugin
     */
    public function init() {
        
        // Add admin menu
        add_action('admin_menu', array($this, 'add_admin_menu'));
        
        // Register settings
        add_action('admin_init', array($this, 'register_settings'));
        
        // Add settings link to plugin page
        add_filter('plugin_action_links_' . plugin_basename(__FILE__), array($this, 'add_settings_link'));
        
        // The public footer only loads the chat widget. It does not print a credit link.
        add_action('wp_footer', array($this, 'enqueue_widget'));
        
        // Handle bot settings download
        add_action('admin_post_ICS_download_settings', array($this, 'download_bot_settings'));

        // Tell ICS when a page, post or product is published or updated, so the
        // chatbot re-reads it if that page is one of its knowledge sources.
        add_action('transition_post_status', array($this, 'notify_content_changed'), 10, 3);
    }

    /**
     * Non-blocking ping to ICS after a publish or update. ICS ignores pages that
     * are not knowledge sources for this chatbot, so nothing private is sent.
     */
    public function notify_content_changed($new_status, $old_status, $post) {
        if ($new_status !== 'publish' || wp_is_post_revision($post) || wp_is_post_autosave($post)) {
            return;
        }
        if (!is_post_type_viewable(get_post_type($post))) {
            return;
        }
        $chatbot_id = get_option('ICS_chatbot_id');
        $api_url = get_option('ICS_api_url', '');
        $permalink = get_permalink($post);
        if (empty($chatbot_id) || empty($api_url) || empty($permalink)) {
            return;
        }
        wp_remote_post(untrailingslashit($api_url) . '/api/public/knowledge-refresh', array(
            'blocking' => false,
            'timeout'  => 2,
            'headers'  => array('Content-Type' => 'application/json'),
            'body'     => wp_json_encode(array('chatbotId' => $chatbot_id, 'url' => $permalink)),
        ));
    }
    
    /**
     * Add admin menu
     */
    public function add_admin_menu() {
        add_options_page(
            __('ICS Settings', 'ICS-widget'),
            __('ICS', 'ICS-widget'),
            'manage_options',
            'ICS-settings',
            array($this, 'settings_page')
        );
    }
    
    /**
     * Register settings
     */
    public function register_settings() {
        register_setting('ICS_settings', 'ICS_chatbot_id', array(
            'type' => 'string',
            'sanitize_callback' => 'sanitize_text_field',
            'default' => ''
        ));
        
        register_setting('ICS_settings', 'ICS_api_url', array(
            'type' => 'string',
            'sanitize_callback' => 'esc_url_raw',
            'default' => 'https://your-app.com'
        ));
        
        register_setting('ICS_settings', 'ICS_enabled', array(
            'type' => 'boolean',
            'sanitize_callback' => 'rest_sanitize_boolean',
            'default' => true
        ));

        register_setting('ICS_settings', 'ICS_woo_consumer_secret', array(
            'type' => 'string',
            'sanitize_callback' => array($this, 'sanitize_consumer_secret'),
            'default' => ''
        ));
    }

    /**
     * Keep the saved consumer secret when the password field is left blank.
     */
    public function sanitize_consumer_secret($value) {
        $value = is_string($value) ? trim($value) : '';
        if ($value === '') {
            $current = get_option('ICS_woo_consumer_secret', '');
            return is_string($current) ? $current : '';
        }
        return $value;
    }
    
    /**
     * Add settings link to plugin page
     */
    public function add_settings_link($links) {
        $settings_link = '<a href="' . admin_url('options-general.php?page=ICS-settings') . '">' . __('Settings', 'ICS-widget') . '</a>';
        array_unshift($links, $settings_link);
        return $links;
    }
    
    /**
     * Settings page
     */
    public function settings_page() {
        // Check user capabilities
        if (!current_user_can('manage_options')) {
            return;
        }
        
        // Save settings message
        if (isset($_GET['settings-updated'])) {
            add_settings_error('ICS_messages', 'ICS_message', __('Settings saved.', 'ICS-widget'), 'updated');
        }
        
        settings_errors('ICS_messages');
        ?>
        <div class="wrap">
            <h1><?php echo esc_html(get_admin_page_title()); ?></h1>
            
            <form action="options.php" method="post">
                <?php
                settings_fields('ICS_settings');
                do_settings_sections('ICS_settings');
                ?>
                
                <table class="form-table" role="presentation">
                    <tbody>
                        <tr>
                            <th scope="row">
                                <label for="ICS_enabled"><?php _e('Enable Widget', 'ICS-widget'); ?></label>
                            </th>
                            <td>
                                <input 
                                    type="checkbox" 
                                    id="ICS_enabled" 
                                    name="ICS_enabled" 
                                    value="1" 
                                    <?php checked(get_option('ICS_enabled'), true); ?>
                                />
                                <p class="description">
                                    <?php _e('Check this option to display the widget on your site.', 'ICS-widget'); ?>
                                </p>
                            </td>
                        </tr>
                        <tr>
                            <th scope="row">
                                <label for="ICS_chatbot_id"><?php _e('Chatbot ID', 'ICS-widget'); ?></label>
                            </th>
                            <td>
                                <input 
                                    type="text" 
                                    id="ICS_chatbot_id" 
                                    name="ICS_chatbot_id" 
                                    value="<?php echo esc_attr(get_option('ICS_chatbot_id')); ?>" 
                                    class="regular-text" 
                                    placeholder="cmhpc3ehw00052u1rjbyfdqdq"
                                    required
                                />
                                <p class="description">
                                    <?php _e('Enter your Chatbot ID from your ICS dashboard.', 'ICS-widget'); ?>
                                    <br>
                                    <a href="<?php echo esc_url(get_option('ICS_api_url', 'https://your-app.com')); ?>/dashboard/chatbots" target="_blank">
                                        <?php _e('Click here to find your Chatbot ID', 'ICS-widget'); ?>
                                    </a>
                                </p>
                            </td>
                        </tr>
                        <tr>
                            <th scope="row">
                                <label for="ICS_api_url"><?php _e('API URL', 'ICS-widget'); ?></label>
                            </th>
                            <td>
                                <input 
                                    type="url" 
                                    id="ICS_api_url" 
                                    name="ICS_api_url" 
                                    value="<?php echo esc_attr(get_option('ICS_api_url', 'https://your-app.com')); ?>" 
                                    class="regular-text" 
                                    placeholder="https://your-app.com"
                                />
                                <p class="description">
                                    <?php _e('The API URL of your ICS application. You don\'t need to change the default value.', 'ICS-widget'); ?>
                                </p>
                            </td>
                        </tr>
                        <tr>
                            <th scope="row">
                                <label for="ICS_woo_consumer_secret"><?php _e('WooCommerce consumer secret', 'ICS-widget'); ?></label>
                            </th>
                            <td>
                                <input
                                    type="password"
                                    id="ICS_woo_consumer_secret"
                                    name="ICS_woo_consumer_secret"
                                    value=""
                                    class="regular-text"
                                    autocomplete="new-password"
                                />
                                <p class="description">
                                    <?php
                                    $secret_saved = get_option('ICS_woo_consumer_secret');
                                    if (is_string($secret_saved) && $secret_saved !== '') {
                                        _e('A secret is saved. Leave this blank to keep it. Logged-in customers can then look up their own orders without typing a PIN.', 'ICS-widget');
                                    } else {
                                        _e('Paste the same WooCommerce REST consumer secret saved in ICS. It is used only to sign a short-lived token for logged-in customers.', 'ICS-widget');
                                    }
                                    ?>
                                </p>
                            </td>
                        </tr>
                    </tbody>
                </table>
                
                <?php submit_button(__('Save Settings', 'ICS-widget')); ?>
            </form>
            
            <div class="card" style="max-width: 800px; margin-top: 20px;">
                <h2><?php _e('Usage', 'ICS-widget'); ?></h2>
                <ol>
                    <li><?php _e('Log in to your ICS dashboard', 'ICS-widget'); ?></li>
                    <li><?php _e('Copy your Chatbot ID from the Chatbots page', 'ICS-widget'); ?></li>
                    <li><?php _e('Paste your Chatbot ID in the form above', 'ICS-widget'); ?></li>
                    <li><?php _e('Check the "Enable Widget" option', 'ICS-widget'); ?></li>
                    <li><?php _e('Click the "Save Settings" button', 'ICS-widget'); ?></li>
                    <li><?php _e('The widget will automatically appear on your site!', 'ICS-widget'); ?></li>
                </ol>
            </div>
            
            <div class="card" style="max-width: 800px; margin-top: 20px;">
                <h2><?php _e('Preview', 'ICS-widget'); ?></h2>
                <?php
                $chatbot_id = get_option('ICS_chatbot_id');
                $api_url = get_option('ICS_api_url', 'https://your-app.com');
                if ($chatbot_id) {
                    echo '<p><strong>' . __('Widget Code:', 'ICS-widget') . '</strong></p>';
                    echo '<pre style="background: #f5f5f5; padding: 15px; border-radius: 4px; overflow-x: auto;"><code>&lt;script src="' . esc_html($api_url) . '/widget.js" data-chatbot-id="' . esc_html($chatbot_id) . '" async&gt;&lt;/script&gt;</code></pre>';
                    
                    // Download Bot Settings Button
                    echo '<p style="margin-top: 15px;">';
                    echo '<a href="' . esc_url(admin_url('admin-post.php?action=ICS_download_settings&chatbot_id=' . urlencode($chatbot_id) . '&api_url=' . urlencode($api_url))) . '" class="button button-secondary" style="margin-right: 10px;">';
                    echo __('Download Bot Settings', 'ICS-widget');
                    echo '</a>';
                    echo '<span class="description">' . __('Download your bot settings as a JSON file.', 'ICS-widget') . '</span>';
                    echo '</p>';
                } else {
                    echo '<p>' . __('Enter and save your Chatbot ID, and the widget code will appear here.', 'ICS-widget') . '</p>';
                }
                ?>
            </div>
        </div>
        <?php
    }
    
    /**
     * Enqueue widget script
     */
    public function enqueue_widget() {
        // Check if widget is enabled
        if (!get_option('ICS_enabled', true)) {
            return;
        }
        
        // Get chatbot ID
        $chatbot_id = get_option('ICS_chatbot_id');
        if (empty($chatbot_id)) {
            return;
        }
        
        // Get API URL
        $api_url = get_option('ICS_api_url', 'https://your-app.com');
        $visitor_token = $this->visitor_token($chatbot_id);

        if ($visitor_token !== '') {
            echo '<script>window.ICS_WOO_VISITOR=' . wp_json_encode($visitor_token) . ';</script>';
        }

        // Enqueue widget script
        ?>
        <script>
        (function() {
            var script = document.createElement('script');
            script.src = '<?php echo esc_url($api_url); ?>/widget.js';
            script.setAttribute('data-chatbot-id', '<?php echo esc_js($chatbot_id); ?>');
            document.body.appendChild(script);
        })();
        </script>
        <?php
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
            'email' => $email,
            'exp' => time() + 600,
        ))), '+/', '-_'), '=');
        $sig = rtrim(strtr(base64_encode(hash_hmac('sha256', $payload, $secret, true)), '+/', '-_'), '=');
        return $payload . '.' . $sig;
    }
    
    /**
     * Download bot settings as JSON
     */
    public function download_bot_settings() {
        // Check user capabilities
        if (!current_user_can('manage_options')) {
            wp_die(__('You do not have permission to access this page.', 'ICS-widget'));
        }
        
        // Get parameters
        $chatbot_id = isset($_GET['chatbot_id']) ? sanitize_text_field($_GET['chatbot_id']) : '';
        $api_url = isset($_GET['api_url']) ? esc_url_raw($_GET['api_url']) : 'https://your-app.com';
        
        if (empty($chatbot_id)) {
            wp_die(__('Chatbot ID is required.', 'ICS-widget'));
        }
        
        // Fetch bot settings from API
        $api_endpoint = rtrim($api_url, '/') . '/api/chatbots/' . urlencode($chatbot_id);
        
        $response = wp_remote_get($api_endpoint, array(
            'timeout' => 30,
            'headers' => array(
                'Accept' => 'application/json',
            ),
        ));
        
        if (is_wp_error($response)) {
            wp_die(__('Failed to fetch bot settings: ', 'ICS-widget') . $response->get_error_message());
        }
        
        $status_code = wp_remote_retrieve_response_code($response);
        if ($status_code !== 200) {
            $body = wp_remote_retrieve_body($response);
            wp_die(__('Failed to fetch bot settings. Status code: ', 'ICS-widget') . $status_code);
        }
        
        $bot_settings = json_decode(wp_remote_retrieve_body($response), true);
        
        if (json_last_error() !== JSON_ERROR_NONE) {
            wp_die(__('Invalid JSON response from API.', 'ICS-widget'));
        }
        
        // Set headers for file download
        $filename = 'ICS-bot-settings-' . sanitize_file_name($chatbot_id) . '-' . date('Y-m-d') . '.json';
        
        header('Content-Type: application/json');
        header('Content-Disposition: attachment; filename="' . $filename . '"');
        header('Content-Length: ' . strlen(json_encode($bot_settings, JSON_PRETTY_PRINT)));
        header('Cache-Control: no-cache, must-revalidate');
        header('Pragma: no-cache');
        
        // Output JSON
        echo json_encode($bot_settings, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        exit;
    }
}

// Initialize plugin
new ICS_Widget();


