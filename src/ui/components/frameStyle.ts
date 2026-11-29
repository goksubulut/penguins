/** 9-slice frame from a 768×768 image (section 4.5: corners ≈ 96 px at 1x). */
export const frameStyle = (url: string, slice = 150, width = 44) => ({
  borderStyle: 'solid',
  borderWidth: width,
  borderImage: `url(${url}) ${slice} fill / ${width}px stretch`,
  background: 'transparent',
  boxShadow: 'none',
});
