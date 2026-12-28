import { defineCliConfig } from 'sanity/cli'

export default defineCliConfig({
  api: {
    projectId: process.env.SANITY_STUDIO_PROJECT_ID || 'on0ex4fe',
    dataset: process.env.SANITY_STUDIO_DATASET || 'production',
  },
  studioHost: 'iris-storefront',
  deployment: { autoUpdates: true },
})
