<?php
/**
 * Runs when the plugin is deleted from Plugins → Installed Plugins.
 * Removes every option the plugin stored, on every site of a multisite network.
 * Nothing on Instant Chat Support is deleted: your chatbot and its chats stay in your account.
 */

if (!defined('WP_UNINSTALL_PLUGIN')) {
    exit;
}

function ics_widget_delete_options() {
    foreach (array('ICS_chatbot_id', 'ICS_api_url', 'ICS_enabled', 'ICS_woo_consumer_secret', 'ICS_role_version') as $option) {
        delete_option($option);
    }
    // Users who had the role keep their account but lose its capabilities.
    remove_role('ics_order_assistant');
}

if (is_multisite()) {
    foreach (get_sites(array('fields' => 'ids', 'number' => 0)) as $site_id) {
        switch_to_blog($site_id);
        ics_widget_delete_options();
        restore_current_blog();
    }
} else {
    ics_widget_delete_options();
}
