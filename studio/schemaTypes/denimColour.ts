import { defineField, defineType } from 'sanity'
import { DropIcon } from '@sanity/icons/Drop'

export const denimColour = defineType({
  name: 'denimColour',
  title: 'Denim colour',
  type: 'document',
  icon: DropIcon,
  description: 'A denim wash customers can choose for pre-orders, e.g. Light Wash or Black.',
  fields: [
    defineField({ name: 'name', type: 'string', validation: (rule) => rule.required().max(40) }),
    defineField({
      name: 'swatchColour',
      title: 'Swatch colour',
      type: 'string',
      description: 'The colour of the little dot on the website, as a hex code like #6f8fb4.',
      validation: (rule) => rule.required().regex(/^#[0-9a-fA-F]{6}$/, { name: 'hex colour' }),
    }),
    defineField({
      name: 'swatchImage',
      title: 'Swatch photo (optional)',
      type: 'image',
      description: 'A close-up of the denim. Used instead of the colour dot when added.',
      options: { hotspot: true },
    }),
    defineField({
      name: 'available',
      type: 'boolean',
      description: 'Turn off when you run out of this denim. It disappears from the website.',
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
