// Change the store name and currency here. Colours live at the top of index.css.
export const STORE_NAME = 'Celadon'
const formatter = new Intl.NumberFormat('en-PK', { style: 'currency', currency: 'PKR', maximumFractionDigits: 0 })
export const money = (value) => formatter.format(value)
