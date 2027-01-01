// Change the store name and currency here. Colours live at the top of index.css.
export const STORE_NAME = 'Celadon'
const formatter = new Intl.NumberFormat('en-PK', { style: 'currency', currency: 'PKR', maximumFractionDigits: 0 })
export const money = (value) => formatter.format(value)
export const WHATSAPP_LINK = 'https://wa.me/923045224142?text=Hi%2C%20I%27d%20like%20to%20know%20more%20about%20your%20collection.'
