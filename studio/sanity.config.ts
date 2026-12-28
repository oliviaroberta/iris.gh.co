import { defineConfig } from 'sanity'
import { structureTool } from 'sanity/structure'
import { visionTool } from '@sanity/vision'
import { schemaTypes } from './schemaTypes'
import { structure } from './structure'

// Project ID is not a secret. Set SANITY_STUDIO_PROJECT_ID, or replace the fallback below.
const projectId = process.env.SANITY_STUDIO_PROJECT_ID || 'on0ex4fe'
const dataset = process.env.SANITY_STUDIO_DATASET || 'production'

export default defineConfig({
  name: 'iris',
  title: 'IRIS',
  projectId,
  dataset,
  plugins: [structureTool({ structure }), visionTool()],
  schema: { types: schemaTypes },
})
