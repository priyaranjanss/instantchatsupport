import fs from 'fs';
import path from 'path';

/**
 * Checks for the existence of optional plugins (features) in the file system.
 * This allows for a "Plug-and-Play" architecture where features are enabled
 * simply by adding their files to the project.
 */
export function getAvailablePlugins() {
    // Check for Workflows plugin
    // We check if the dashboard page for workflows exists
    const workflowDashboardPath = path.join(process.cwd(), 'app/dashboard/workflows/page.tsx');

    // We can also check for the API route
    const workflowApiPath = path.join(process.cwd(), 'app/api/workflows/route.ts');

    // It's considered "available" if the dashboard page exists
    const hasWorkflows = fs.existsSync(workflowDashboardPath);

    return {
        workflows: hasWorkflows,
    };
}
