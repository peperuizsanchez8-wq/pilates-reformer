export default {
  content: ['./app.html', './*.{js,jsx}'],
  theme: { extend: {
    colors: { ink:'#1d2a33', brand:{ DEFAULT:'#8a4f6d', dark:'#6d3c55', soft:'#f3e6ed' }, sand:'#faf7f5' },
    fontFamily: { sans:['Inter','system-ui','sans-serif'], display:['"DM Serif Display"','Georgia','serif'] }
  } },
  plugins: []
}
