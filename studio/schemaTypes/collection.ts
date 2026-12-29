import { defineField, defineType } from 'sanity'
import { FolderIcon } from '@sanity/icons/Folder'

export const collection = defineType({
  name: 'collection',
  type: 'document',
  icon: FolderIcon,
  description: 'A group of styles launched together, e.g. Heritage Denim Edition.',
  fields: [
    defineField({ name: 'title', type: 'string', validation: (rule) => rule.required().max(60) }),
    defineField({ name: 'slug', title: 'Web address', type: 'slug', options: { source: 'title' }, validation: (rule) => rule.required() }),
    defineField({ name: 'season', type: 'string', description: 'e.g. SS26', validation: (rule) => rule.max(20) }),
    defineField({ name: 'description', type: 'text', rows: 6, validation: (rule) => rule.max(1500) }),
    defineField({
      name: 'coverImage',
      type: 'image',
      options: { hotspot: true },
      fields: [defineField({ name: 'alt', title: 'Alternative text', type: 'string', description: 'Describe the photo for people who cannot see it.' })],
    }),
    defineField({ name: 'sortOrder', title: 'Order on the website', type: 'number', initialValue: 10 }),
  ],
  preview: { select: { title: 'title', subtitle: 'season', media: 'coverImage' } },
})
