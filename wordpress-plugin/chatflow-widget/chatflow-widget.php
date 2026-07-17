<?php
/**
 * Plugin Name: ChatFlow Widget
 * Description: Easily add ChatFlow chatbot widget to your WordPress site. Just enter your Chatbot ID and the widget will be automatically integrated into your site.
 * Version: 1.0.0
 * Author: ChatFlow
 * License: GPL v2 or later
 * License URI: https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain: chatflow-widget
 * Domain Path: /languages
 */

// Exit if accessed directly
if (!defined('ABSPATH')) {
    exit;
}

// Define plugin constants
define('CHATFLOW_VERSION', '1.0.0');
define('CHATFLOW_PLUGIN_DIR', plugin_dir_path(__FILE__));
define('CHATFLOW_PLUGIN_URL', plugin_dir_url(__FILE__));

/**
 * Main ChatFlow Widget Class
 */
class ChatFlow_Widget {
    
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
        if (!get_option('chatflow_chatbot_id')) {
            add_option('chatflow_chatbot_id', '');
        }
        if (!get_option('chatflow_api_url')) {
            add_option('chatflow_api_url', 'https://your-app.com');
        }
        if (!get_option('chatflow_enabled')) {
            add_option('chatflow_enabled', true);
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
        // Load text domain for translations
        load_plugin_textdomain('chatflow-widget', false, dirname(plugin_basename(__FILE__)) . '/languages');
        
        // Add admin menu
        add_action('admin_menu', array($this, 'add_admin_menu'));
        
        // Register settings
        add_action('admin_init', array($this, 'register_settings'));
        
        // Add settings link to plugin page
        add_filter('plugin_action_links_' . plugin_basename(__FILE__), array($this, 'add_settings_link'));
        
        // Enqueue widget script
        add_action('wp_footer', array($this, 'enqueue_widget'));
        
        // Handle bot settings download
        add_action('admin_post_chatflow_download_settings', array($this, 'download_bot_settings'));
    }
    
    /**
     * Add admin menu
     */
    public function add_admin_menu() {
        add_options_page(
            __('ChatFlow Settings', 'chatflow-widget'),
            __('ChatFlow', 'chatflow-widget'),
            'manage_options',
            'chatflow-settings',
            array($this, 'settings_page')
        );
    }
    
    /**
     * Register settings
     */
    public function register_settings() {
        register_setting('chatflow_settings', 'chatflow_chatbot_id', array(
            'type' => 'string',
            'sanitize_callback' => 'sanitize_text_field',
            'default' => ''
        ));
        
        register_setting('chatflow_settings', 'chatflow_api_url', array(
            'type' => 'string',
            'sanitize_callback' => 'esc_url_raw',
            'default' => 'https://your-app.com'
        ));
        
        register_setting('chatflow_settings', 'chatflow_enabled', array(
            'type' => 'boolean',
            'sanitize_callback' => 'rest_sanitize_boolean',
            'default' => true
        ));
    }
    
    /**
     * Add settings link to plugin page
     */
    public function add_settings_link($links) {
        $settings_link = '<a href="' . admin_url('options-general.php?page=chatflow-settings') . '">' . __('Settings', 'chatflow-widget') . '</a>';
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
            add_settings_error('chatflow_messages', 'chatflow_message', __('Settings saved.', 'chatflow-widget'), 'updated');
        }
        
        settings_errors('chatflow_messages');
        ?>
        <div class="wrap">
            <h1><?php echo esc_html(get_admin_page_title()); ?></h1>
            
            <form action="options.php" method="post">
                <?php
                settings_fields('chatflow_settings');
                do_settings_sections('chatflow_settings');
                ?>
                
                <table class="form-table" role="presentation">
                    <tbody>
                        <tr>
                            <th scope="row">
                                <label for="chatflow_enabled"><?php _e('Enable Widget', 'chatflow-widget'); ?></label>
                            </th>
                            <td>
                                <input 
                                    type="checkbox" 
                                    id="chatflow_enabled" 
                                    name="chatflow_enabled" 
                                    value="1" 
                                    <?php checked(get_option('chatflow_enabled'), true); ?>
                                />
                                <p class="description">
                                    <?php _e('Check this option to display the widget on your site.', 'chatflow-widget'); ?>
                                </p>
                            </td>
                        </tr>
                        <tr>
                            <th scope="row">
                                <label for="chatflow_chatbot_id"><?php _e('Chatbot ID', 'chatflow-widget'); ?></label>
                            </th>
                            <td>
                                <input 
                                    type="text" 
                                    id="chatflow_chatbot_id" 
                                    name="chatflow_chatbot_id" 
                                    value="<?php echo esc_attr(get_option('chatflow_chatbot_id')); ?>" 
                                    class="regular-text" 
                                    placeholder="cmhpc3ehw00052u1rjbyfdqdq"
                                    required
                                />
                                <p class="description">
                                    <?php _e('Enter your Chatbot ID from your ChatFlow dashboard.', 'chatflow-widget'); ?>
                                    <br>
                                    <a href="<?php echo esc_url(get_option('chatflow_api_url', 'https://your-app.com')); ?>/dashboard/chatbots" target="_blank">
                                        <?php _e('Click here to find your Chatbot ID', 'chatflow-widget'); ?>
                                    </a>
                                </p>
                            </td>
                        </tr>
                        <tr>
                            <th scope="row">
                                <label for="chatflow_api_url"><?php _e('API URL', 'chatflow-widget'); ?></label>
                            </th>
                            <td>
                                <input 
                                    type="url" 
                                    id="chatflow_api_url" 
                                    name="chatflow_api_url" 
                                    value="<?php echo esc_attr(get_option('chatflow_api_url', 'https://your-app.com')); ?>" 
                                    class="regular-text" 
                                    placeholder="https://your-app.com"
                                />
                                <p class="description">
                                    <?php _e('The API URL of your ChatFlow application. You don\'t need to change the default value.', 'chatflow-widget'); ?>
                                </p>
                            </td>
                        </tr>
                    </tbody>
                </table>
                
                <?php submit_button(__('Save Settings', 'chatflow-widget')); ?>
            </form>
            
            <div class="card" style="max-width: 800px; margin-top: 20px;">
                <h2><?php _e('Usage', 'chatflow-widget'); ?></h2>
                <ol>
                    <li><?php _e('Log in to your ChatFlow dashboard', 'chatflow-widget'); ?></li>
                    <li><?php _e('Copy your Chatbot ID from the Chatbots page', 'chatflow-widget'); ?></li>
                    <li><?php _e('Paste your Chatbot ID in the form above', 'chatflow-widget'); ?></li>
                    <li><?php _e('Check the "Enable Widget" option', 'chatflow-widget'); ?></li>
                    <li><?php _e('Click the "Save Settings" button', 'chatflow-widget'); ?></li>
                    <li><?php _e('The widget will automatically appear on your site!', 'chatflow-widget'); ?></li>
                </ol>
            </div>
            
            <div class="card" style="max-width: 800px; margin-top: 20px;">
                <h2><?php _e('Preview', 'chatflow-widget'); ?></h2>
                <?php
                $chatbot_id = get_option('chatflow_chatbot_id');
                $api_url = get_option('chatflow_api_url', 'https://your-app.com');
                if ($chatbot_id) {
                    echo '<p><strong>' . __('Widget Code:', 'chatflow-widget') . '</strong></p>';
                    echo '<pre style="background: #f5f5f5; padding: 15px; border-radius: 4px; overflow-x: auto;"><code>&lt;script src="' . esc_html($api_url) . '/widget.js?id=' . esc_html($chatbot_id) . '"&gt;&lt;/script&gt;</code></pre>';
                    
                    // Download Bot Settings Button
                    echo '<p style="margin-top: 15px;">';
                    echo '<a href="' . esc_url(admin_url('admin-post.php?action=chatflow_download_settings&chatbot_id=' . urlencode($chatbot_id) . '&api_url=' . urlencode($api_url))) . '" class="button button-secondary" style="margin-right: 10px;">';
                    echo __('Download Bot Settings', 'chatflow-widget');
                    echo '</a>';
                    echo '<span class="description">' . __('Download your bot settings as a JSON file.', 'chatflow-widget') . '</span>';
                    echo '</p>';
                } else {
                    echo '<p>' . __('Enter and save your Chatbot ID, and the widget code will appear here.', 'chatflow-widget') . '</p>';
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
        if (!get_option('chatflow_enabled', true)) {
            return;
        }
        
        // Get chatbot ID
        $chatbot_id = get_option('chatflow_chatbot_id');
        if (empty($chatbot_id)) {
            return;
        }
        
        // Get API URL
        $api_url = get_option('chatflow_api_url', 'https://your-app.com');
        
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
     * Download bot settings as JSON
     */
    public function download_bot_settings() {
        // Check user capabilities
        if (!current_user_can('manage_options')) {
            wp_die(__('You do not have permission to access this page.', 'chatflow-widget'));
        }
        
        // Get parameters
        $chatbot_id = isset($_GET['chatbot_id']) ? sanitize_text_field($_GET['chatbot_id']) : '';
        $api_url = isset($_GET['api_url']) ? esc_url_raw($_GET['api_url']) : 'https://your-app.com';
        
        if (empty($chatbot_id)) {
            wp_die(__('Chatbot ID is required.', 'chatflow-widget'));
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
            wp_die(__('Failed to fetch bot settings: ', 'chatflow-widget') . $response->get_error_message());
        }
        
        $status_code = wp_remote_retrieve_response_code($response);
        if ($status_code !== 200) {
            $body = wp_remote_retrieve_body($response);
            wp_die(__('Failed to fetch bot settings. Status code: ', 'chatflow-widget') . $status_code);
        }
        
        $bot_settings = json_decode(wp_remote_retrieve_body($response), true);
        
        if (json_last_error() !== JSON_ERROR_NONE) {
            wp_die(__('Invalid JSON response from API.', 'chatflow-widget'));
        }
        
        // Set headers for file download
        $filename = 'chatflow-bot-settings-' . sanitize_file_name($chatbot_id) . '-' . date('Y-m-d') . '.json';
        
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
new ChatFlow_Widget();


