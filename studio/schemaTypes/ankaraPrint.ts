import { defineField, defineType } from 'sanity'
import { ColorWheelIcon } from '@sanity/icons/ColorWheel'

export const ankaraPrint = defineType({
  name: 'ankaraPrint',
  title: 'Ankara print',
  type: 'document',
  icon: ColorWheelIcon,
  description: 'A fabric customers can choose for pre-orders.',
  fields: [
    defineField({ name: 'name', type: 'string', description: 'A simple name customers will see, e.g. "Gold Kente".', validation: (rule) => rule.required().max(40) }),
    defineField({
      name: 'swatchImage',
      title: 'Fabric photo',
      type: 'image',
      description: 'Lay the fabric flat in daylight and photograph it close up so the pattern fills the frame.',
      options: { hotspot: true },
      validation: (rule) => rule.required(),
    }),
    defineField({ name: 'description', type: 'string', description: 'Optional, e.g. "Bold red and gold Kente weave".', validation: (rule) => rule.max(120) }),
    defineField({
      name: 'available',
      type: 'boolean',
      description: 'Turn off when this fabric runs out. It disappears from the website.',
      initialValue: true,
    }),
    defineField({ name: 'sortOrder', title: 'Order on the website', type: 'number', initialValue: 10 }),
  ],
  orderings: [{ title: 'Website order', name: 'sortOrder', by: [{ field: 'sortOrder', direction: 'asc' }] }],
  preview: {
    select: { title: 'name', available: 'available', media: 'swatchImage' },
    prepare: ({ title, available, media }) => ({ title, subtitle: available === false ? 'Not available' : 'Available', media }),
  },
})
