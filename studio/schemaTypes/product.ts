import { defineArrayMember, defineField, defineType } from 'sanity'
import { TagIcon } from '@sanity/icons/Tag'

const SIZES = ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL', '4XL']

const photo = defineArrayMember({
  type: 'image',
  options: { hotspot: true },
  fields: [defineField({ name: 'alt', title: 'Alternative text', type: 'string', description: 'Describe the photo, e.g. "Model in light-blue jeans with a Kente hem".' })],
})

const readyPiece = defineArrayMember({
  name: 'readyPiece',
  title: 'Ready piece',
  type: 'object',
  description: 'A finished pair you already have.',
  fields: [
    defineField({ name: 'denim', type: 'reference', to: [{ type: 'denimColour' }], validation: (rule) => rule.required() }),
    defineField({ name: 'print', title: 'Ankara print', type: 'reference', to: [{ type: 'ankaraPrint' }], validation: (rule) => rule.required() }),
    defineField({ name: 'photos', type: 'array', of: [photo], description: 'Photos of this exact pair. Leave empty to use the style photos.' }),
    defineField({ name: 'price', title: 'Price (optional)', type: 'number', description: 'Only fill in if this pair costs something different from the style price.', validation: (rule) => rule.positive() }),
    defineField({
      name: 'stock',
      title: 'Stock by size',
      type: 'array',
      description: 'How many you have of each size. The website reduces these automatically when a pair is paid for.',
      of: [defineArrayMember({
        type: 'object',
        name: 'sizeStock',
        fields: [
          defineField({ name: 'size', type: 'string', options: { list: SIZES }, validation: (rule) => rule.required() }),
          defineField({ name: 'quantity', type: 'number', initialValue: 1, validation: (rule) => rule.required().integer().min(0) }),
        ],
        preview: { select: { size: 'size', quantity: 'quantity' }, prepare: ({ size, quantity }) => ({ title: `${size}: ${quantity ?? 0} left` }) },
      })],
      validation: (rule) => rule.required().min(1),
    }),
  ],
  preview: {
    select: { denim: 'denim.name', print: 'print.name', media: 'photos.0', stock: 'stock' },
    prepare: ({ denim, print, media, stock }) => {
      const left = (stock || []).reduce((sum: number, item: { quantity?: number }) => sum + (item.quantity || 0), 0)
      return { title: `${denim || '?'} · ${print || '?'}`, subtitle: left ? `${left} in stock` : 'Sold out', media }
    },
  },
})

export const product = defineType({
  name: 'product',
  title: 'Style',
  type: 'document',
  icon: TagIcon,
  description: 'One jean design, e.g. Ohemaa. Sell it ready to wear, made to order, or both.',
  groups: [
    { name: 'details', title: 'Details', default: true },
    { name: 'selling', title: 'How it sells' },
    { name: 'preOrder', title: 'Pre-order options' },
    { name: 'ready', title: 'Ready to wear' },
  ],
  fields: [
    defineField({ name: 'name', type: 'string', group: 'details', validation: (rule) => rule.required().max(60) }),
    defineField({ name: 'slug', title: 'Web address', type: 'slug', group: 'details', options: { source: 'name' }, validation: (rule) => rule.required() }),
    defineField({ name: 'collection', type: 'reference', to: [{ type: 'collection' }], group: 'details', validation: (rule) => rule.required() }),
    defineField({ name: 'subtitle', type: 'string', group: 'details', description: 'Short line under the name, e.g. "Kente hem wide-leg jean".', validation: (rule) => rule.max(80) }),
    defineField({ name: 'description', type: 'text', rows: 4, group: 'details', validation: (rule) => rule.max(800) }),
    defineField({ name: 'story', type: 'text', rows: 4, group: 'details', description: 'The longer story behind the design, shown further down the page.', validation: (rule) => rule.max(1200) }),
    defineField({ name: 'details', title: 'Product details', type: 'array', of: [defineArrayMember({ type: 'string' })], group: 'details', description: 'Bullet points, e.g. "High-rise wide-leg silhouette".' }),
    defineField({ name: 'price', title: 'Price (GH₵)', type: 'number', group: 'details', validation: (rule) => rule.required().positive() }),
    defineField({ name: 'sizes', type: 'array', of: [defineArrayMember({ type: 'string' })], group: 'details', options: { list: SIZES, layout: 'grid' }, initialValue: ['XS', 'S', 'M', 'L', 'XL'], validation: (rule) => rule.required().min(1).unique() }),
    defineField({ name: 'photos', title: 'Style photos', type: 'array', of: [photo], group: 'details', description: 'The first photo is the main one. Add several angles.', validation: (rule) => rule.required().min(1) }),
    defineField({ name: 'featured', type: 'boolean', group: 'details', initialValue: false }),
    defineField({ name: 'isNew', title: 'Show as new', type: 'boolean', group: 'details', initialValue: true }),
    defineField({ name: 'sortOrder', title: 'Order on the website', type: 'number', group: 'details', initialValue: 10 }),

    defineField({
      name: 'sellingMode',
      title: 'How this style sells',
      type: 'string',
      group: 'selling',
      options: {
        list: [
          { title: 'Pre-order only: made after the customer pays', value: 'preorder' },
          { title: 'Ready to wear only: pairs you already have', value: 'ready' },
          { title: 'Both', value: 'both' },
        ],
        layout: 'radio',
      },
      initialValue: 'preorder',
      validation: (rule) => rule.required(),
    }),
    defineField({ name: 'hidden', title: 'Hide from the website', type: 'boolean', group: 'selling', initialValue: false }),

    defineField({ name: 'leadTime', title: 'Pre-order lead time', type: 'string', group: 'preOrder', initialValue: 'Ready in 1–2 weeks', description: 'Shown next to the pre-order button.', hidden: ({ document }) => document?.sellingMode === 'ready' }),
    defineField({ name: 'denimOptions', title: 'Denim colours offered', type: 'array', group: 'preOrder', of: [defineArrayMember({ type: 'reference', to: [{ type: 'denimColour' }] })], validation: (rule) => rule.unique(), hidden: ({ document }) => document?.sellingMode === 'ready' }),
    defineField({ name: 'printOptions', title: 'Ankara prints offered', type: 'array', group: 'preOrder', of: [defineArrayMember({ type: 'reference', to: [{ type: 'ankaraPrint' }] })], validation: (rule) => rule.unique(), hidden: ({ document }) => document?.sellingMode === 'ready' }),
    defineField({ name: 'photoNote', title: 'Note under the photos', type: 'string', group: 'preOrder', description: 'e.g. "Shown in Light Wash with Kente. Yours is made in the denim and print you choose."', hidden: ({ document }) => document?.sellingMode === 'ready' }),
    defineField({ name: 'allowCustomRequests', title: 'Allow "bring your own Ankara" requests', type: 'boolean', group: 'preOrder', initialValue: true }),

    defineField({ name: 'readyPieces', title: 'Ready pieces', type: 'array', group: 'ready', of: [readyPiece], hidden: ({ document }) => document?.sellingMode === 'preorder' }),
  ],
  orderings: [{ title: 'Website order', name: 'sortOrder', by: [{ field: 'sortOrder', direction: 'asc' }] }],
  preview: {
    select: { title: 'name', mode: 'sellingMode', price: 'price', hidden: 'hidden', media: 'photos.0' },
    prepare: ({ title, mode, price, hidden, media }) => ({
      title,
      subtitle: `${hidden ? 'Hidden · ' : ''}${({ preorder: 'Pre-order', ready: 'Ready to wear', both: 'Ready to wear + pre-order' } as Record<string, string>)[mode] || ''} · GH₵${price ?? '?'}`,
      media,
    }),
  },
})
