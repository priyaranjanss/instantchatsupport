# WordPress Plugin Installation Guide

## Method 1: Upload as ZIP File (Recommended)

1. Compress the `chatflow-widget` folder as a ZIP file
2. Log in to the WordPress admin panel
3. Go to **Plugins > Add New** page
4. Click the **Upload Plugin** button
5. Select the ZIP file and click **Install Now**
6. After installation is complete, click **Activate Plugin**

## Method 2: Upload via FTP

1. Download the `chatflow-widget` folder to your computer
2. Connect to your WordPress server using an FTP client
3. Navigate to the `wp-content/plugins/` directory
4. Upload the `chatflow-widget` folder here
5. Go to the **Plugins** page in the WordPress admin panel
6. Find the **ChatFlow Widget** plugin and click **Activate**

## Method 3: Installation via WordPress CLI

```bash
wp plugin install /path/to/chatflow-widget.zip --activate
```

## After Initial Setup

1. Go to **Settings > ChatFlow** page
2. Enter the **Chatbot ID** obtained from your ChatFlow dashboard
3. Check the **Enable Widget** option
4. Click the **Save Settings** button
5. The widget will automatically appear on your site!

## How to Find Chatbot ID

1. Log in to your ChatFlow dashboard: `https://your-app.com/dashboard/chatbots`
2. Click the **Settings** button next to the chatbot you want to add the widget to
3. Go to the **Widget** tab
4. Copy the Chatbot ID (example: `cmhpc3ehw00052u1rjbyfdqdq`)

## Troubleshooting

### Widget not showing

- Make sure the Chatbot ID is entered correctly
- Check that the widget is enabled
- Check the browser console (F12 > Console)
- Ensure the API URL is correct

### Plugin cannot be activated

- Make sure your PHP version is 7.4 or higher
- Make sure your WordPress version is 5.0 or higher
- Ensure the plugin files are fully uploaded

## Updating

To update the plugin:

1. Deactivate the old plugin
2. Install the new version
3. Reactivate the plugin
4. Your settings will be preserved
