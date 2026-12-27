// Sample images are served from client/demo by the Vite development server.
export const demoProducts = [
  {
    name: "Amber Dusk · 50 ml", nameAr: "عنبر الغروب · ٥٠ مل",
    slug: "demo-amber-dusk", category: "perfumes", price: 180, compareAtPrice: 240, stock: 12,
    description: "A warm blend of amber, cedar and vanilla.",
    descriptionAr: "مزيج دافئ من العنبر وخشب الأرز والفانيليا.",
  },
  {
    name: "Blush Rose Box", nameAr: "صندوق الورد الوردي",
    slug: "demo-rose-box", category: "flowers", price: 195, stock: 3,
    description: "Pink and cream roses in a ribbon-wrapped box.",
    descriptionAr: "ورود وردية وكريمية في صندوق مزيّن بشريط.",
  },
  {
    name: "Velvet Lip Duo", nameAr: "ثنائي أحمر الشفاه المخملي",
    slug: "demo-velvet-duo", category: "beauty", price: 96, compareAtPrice: 120, stock: 0,
    description: "Two satin lip colours in rich berry tones.",
    descriptionAr: "درجتان من ألوان التوت بلمسة ساتانية.",
  },
  {
    name: "Ribbon Teddy", nameAr: "دبدوب بشريط عنابي",
    slug: "demo-ribbon-teddy", category: "toys", price: 85, stock: 7,
    variants: [{ size: "25 cm", stock: 4 }, { size: "35 cm", stock: 3 }],
    description: "A soft teddy bear with a burgundy bow, available in two sizes.",
    descriptionAr: "دبدوب ناعم بربطة عنابية متوفر بمقاسين.",
  },
].map(product => ({
  ...product, isFeatured: true, isActive: true,
  images: [`/demo/${product.slug}.webp`],
}));
