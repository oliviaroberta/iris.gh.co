// Customer policies, word for word from "IRIS Website Content SS26 (updated)".
// Each section: { title, paragraphs?, items?, after? } — `after` are paragraphs that follow a list.

export const policies = {
  returns: {
    path: '/returns-exchanges',
    title: 'Returns & Exchanges',
    eyebrow: 'Customer Care',
    intro: 'At IRIS, we want you to love every piece you receive. Each order is carefully prepared and inspected before it leaves us. If your purchase isn’t quite right, we’re happy to assist with an exchange or return, subject to the conditions below.',
    sections: [
      {
        title: 'Returns',
        paragraphs: ['You may request a return within 30 days of receiving your order.', 'To be eligible, the item must:'],
        items: [
          'Be unworn and unwashed.',
          'Be in its original condition, without stains, marks, alterations or signs of use.',
          'Have all original IRIS tags attached.',
          'Be returned with its original packaging and any accompanying accessories.',
          'Not have been altered, personalised or customised.',
        ],
        after: ['For hygiene and product integrity, items that have been worn, washed, altered or damaged after delivery cannot be accepted.'],
      },
      {
        title: 'Exchanges',
        paragraphs: ['We offer exchanges for a different size of the same item, subject to availability. If the required size is unavailable, IRIS may offer store credit or a refund, depending on the circumstances.'],
      },
      {
        title: 'Refunds',
        paragraphs: [
          'Once a returned item has been received and inspected, we will notify you whether the return has been approved. Approved refunds will be issued to the original payment method. Please allow the relevant payment provider additional processing time for funds to reflect.',
          'Original shipping charges are non-refundable unless the return is due to an error on our part or the item received is defective.',
        ],
      },
      {
        title: 'Damaged or Incorrect Items',
        paragraphs: [
          'If you receive an item that is damaged, defective or different from what you ordered, please contact Customer Care within 48 hours of delivery with your order number and clear photographs of the item and packaging.',
          'Where the issue is confirmed to be our error, IRIS will arrange an appropriate replacement, exchange or refund at no additional cost to you.',
        ],
      },
      {
        title: 'Non-Returnable Items',
        items: [
          'Personalised or customised pieces.',
          'Items that have been worn, washed or altered.',
          'Items without their original tags.',
          'Items damaged after delivery through improper care or use.',
          'Items marked Final Sale at the time of purchase.',
        ],
      },
      {
        title: 'How to Request a Return or Exchange',
        paragraphs: [
          'Contact Customer Care with your order number, the item(s) to be returned, the reason for your request, and your preferred resolution: Return or Exchange.',
          'IRIS Customer Care will provide the next steps and return instructions.',
        ],
        contact: true,
      },
    ],
  },
  shipping: {
    path: '/shipping-delivery',
    title: 'Shipping & Delivery',
    eyebrow: 'Customer Care',
    intro: 'Your IRIS experience begins before your order arrives. Every IRIS order is carefully prepared, quality-checked and packaged before it leaves us.',
    sections: [
      { title: 'Ghana', paragraphs: ['Orders within Ghana are typically delivered within 2–5 business days after processing. Delivery times may vary depending on location and item availability.'] },
      { title: 'International', paragraphs: ['International orders are typically delivered within 5–10 business days after processing. Delivery times may vary depending on destination, customs clearance and the selected delivery service.'] },
      {
        title: 'Order Processing',
        paragraphs: [
          'Orders are usually processed within 1–3 business days. Orders placed during weekends or public holidays begin processing on the next business day.',
          'Made-to-order or specially prepared pieces may require additional processing time. Where this applies, the estimated timeframe will be communicated before or at the time of purchase.',
        ],
      },
      { title: 'Tracking', paragraphs: ['Once an order has been dispatched, you will receive a shipping confirmation containing tracking information where available.'] },
      { title: 'Delivery Address', paragraphs: ['You are responsible for providing accurate and complete delivery information. IRIS cannot be held responsible for delays or failed deliveries resulting from incorrect or incomplete information provided at checkout.'] },
      { title: 'Duties & Taxes', paragraphs: ['For international orders, customs duties, import taxes and other charges imposed by the destination country may apply. Where applicable, these charges are the customer’s responsibility unless otherwise stated at checkout.'] },
      { title: 'Delays', paragraphs: ['Delivery times may occasionally be affected by circumstances outside IRIS’s control, including customs clearance, public holidays, weather conditions or courier delays. If an order appears significantly delayed, please contact Customer Care for assistance.'], contact: true },
      { title: 'Lost or Damaged Shipments', paragraphs: ['If a package arrives damaged, please contact IRIS as soon as possible and provide photographs of the packaging and item. If an order is confirmed as lost in transit, IRIS will work with the relevant delivery partner to investigate and resolve the matter.'] },
    ],
  },
};
