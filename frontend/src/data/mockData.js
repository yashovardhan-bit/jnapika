import img1 from '../assets/imageone.jpeg';
import img2 from '../assets/giftcard1.jpeg';
import img3 from '../assets/giftcard2.jpeg';
import draw1 from '../assets/draw-1.jpeg';
import draw2 from '../assets/draw-2.jpeg';
import draw3 from '../assets/draw-3.jpeg';
import draw4 from '../assets/draw-4.jpeg';


import img5 from '../assets/bouquet1.jpeg';
import img6 from '../assets/letter1.jpeg';
import b3 from '../assets/bouquet/b3.jpeg'
import b4 from '../assets/bouquet/b4.jpg'
import b5 from '../assets/bouquet/b5.jpg'
import b6 from '../assets/bouquet/b6.jpg'
import l10 from '../assets/letters/l10.jpeg'
import l11 from '../assets/letters/l11.jpeg'
import l12 from '../assets/letters/l12.jpeg'
import l13 from '../assets/letters/l13.jpeg'
import l14 from '../assets/letters/l14.jpeg'
import l15 from '../assets/letters/l15.jpeg'
import l16 from '../assets/letters/l16.jpeg'
import l17 from '../assets/letters/l17.jpeg'
import l18 from '../assets/letters/l18.jpeg'
import l19 from '../assets/letters/l19.jpeg'

import b20 from '../assets/b1.jpeg'
import b7 from '../assets/b2.jpeg'
import b8 from '../assets/b3.jpeg'
import b9 from '../assets/b4.jpeg'
import b10 from '../assets/b5.jpeg'
import b11 from '../assets/b6.jpeg'
import b12 from '../assets/b7.jpeg'
import b13 from '../assets/b8.jpeg'
import b14 from '../assets/b9.jpeg'
import b15 from '../assets/b10.jpeg'
import b16 from '../assets/b11.jpeg'
import b17 from '../assets/b12.jpeg'
import b18 from '../assets/b13.jpeg'
import b19 from '../assets/b14.jpeg'


import g1 from '../assets/giftcards/g1.jpg'
import g2 from '../assets/giftcards/g2.jpg'
import g3 from '../assets/giftcards/g3.jpg'
import g4 from '../assets/giftcards/g4.jpg'
import g5 from '../assets/giftcards/g5.jpg'
import g6 from '../assets/giftcards/g6.jpeg'

import l1 from '../assets/letters/l1.jpeg'
import l2 from '../assets/letters/l2.jpeg'
import l3 from '../assets/letters/l3.jpeg'
import l4 from '../assets/letters/l4.jpeg'
import l5 from '../assets/letters/l5.jpeg'

import bb1 from '../assets/birthdaybook/bb1.jpg'
import bb2 from '../assets/birthdaybook/bb2.jpg'
import bb3 from '../assets/birthdaybook/bb3.jpg'
import bb4 from '../assets/birthdaybook/bb4.jpg'
import bb5 from '../assets/birthdaybook/bb5.jpg'
import bb6 from '../assets/birthdaybook/bb6.jpg'

import personalizedgift from '../assets/personalizedgift.jpg'

export const CATEGORIES = [
  {
    id: 'all',
    name: 'All Gifts',
    icon: 'Sparkles',
    description: 'Explore our complete handcrafted collection',
    badge: 'Popular'
  },
  {
    id: 'personalized',
    name: 'Customized',
    icon: 'Sparkles',
    description: 'Custom letters, photo frames, photo cards & Customized keepsakes',
    image: personalizedgift,
    badge: 'Custom'
  },
  {
    id: 'vintageletters',
    name: 'Vintage Letters',
    icon: 'Heart',
    description: 'Wax-sealed handwritten letters & sentimental love scrolls',
    image: img6,
    badge: 'memorable'
  },

 
  
  {
    id: 'giftcard',
    name: 'Gift Cards',
    icon: 'Cake',
    description: 'Artistic handcrafted surprise gift cards & vouchers',
    image: img3,
    badge: 'Popular'
  },
  {
    id: 'birthdaybook',
    name: 'Birthday Book',
    icon: 'Crown',
    description: 'Keepsake memory journals & milestone photo books',
    image: img1,
    badge: 'Special'
  },
  {
    id: 'bouquet',
    name: 'Bouquets',
    icon: 'Users',
    description: 'Handmade satin ribbon roses & everlasting flower bunches',
    image: img5,
    badge: 'Cute'
  },
  {
    id: 'pencilart',
    name: 'Pencil Art',
    icon: 'Sun',
    description: 'Custom portrait sketches & hand-drawn charcoal art',
    image: draw3,
    badge: 'New'
  }
];

// Alias for backward compatibility
export const OCCASIONS = CATEGORIES;

export const SEARCH_KEYWORDS = [
  'Gift Cards',
  'Birthday',
  'Letters',
  'Photo Frame',
  'Photo Cards',
  'Bouquet',
  'Pencil Art',
  'Anniversary',
  'Explosion Box'
];

export const PRODUCTS = [
  {
    id: 'prod-1',
    name: 'Handwritten Vintage Letter',
    category: 'vintageletters',
    price: 79,
    // originalPrice: 499,
    // rating: 5.0,
    // reviewsCount: 142,
    isBestseller: true,
    isNew: false,
    isPersonalized: true,
    // offerBadge: 'Handmade',
    image: l1,
    description: 'A deeply personal letter written on aged parchment paper, sealed with real red sealing wax & twine ribbon.',
    material: 'Aged Parchment Paper + Red Sealing Wax',
    deliveryTime: '24 Hours'
  },
  {
    id: 'prod-2',
    name: 'Memory Photo Frame',
    category: 'photoframe',
    price: 899,
    originalPrice: 1199,
    // rating: 5.0,
    // reviewsCount: 126,
    isBestseller: true,
    isNew: false,
    isPersonalized: true,
    // offerBadge: 'Bestseller',
    image: 'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?q=80&w=800&auto=format&fit=crop',
    description: 'Elegant handcrafted wooden frame personalized with your favorite photo and custom engraved text.',
    material: 'Natural Pine Wood + Glass Cover',
    deliveryTime: '24-48 Hours'
  },
  {
    id: 'prod-3',
    name: 'Polaroid Mini Photo Cards Set',
    category: 'photocards',
    price: 299,
    originalPrice: 449,
    // rating: 4.9,
    // reviewsCount: 98,
    isBestseller: true,
    isNew: true,
    isPersonalized: true,
    // offerBadge: 'Pack of 12',
    image: 'https://images.unsplash.com/photo-1526047932273-341f2a7631f9?q=80&w=800&auto=format&fit=crop',
    description: 'Set of 12 glossy Polaroid-style prints with custom captions and fairy light wooden clips.',
    material: '300GSM Glossy Photo Paper',
    deliveryTime: '24 Hours'
  },
  {
    id: 'prod-4',
    name: 'Birthday Celebration Gift Card',
    category: 'giftcard',
    price: "Each card 10/-",
    // originalPrice: 299,
    // rating: 4.8,
    // reviewsCount: 64,
    isBestseller: false,
    isNew: false,
    isPersonalized: true,
    // offerBadge: 'Cute Design',
    image: g1,
    description: 'Pop-up handcrafted birthday card with custom handwritten message space and secret voucher holder.',
    material: 'Textured Craft Cardboard',
    deliveryTime: '24 Hours'
  },
  {
    id: 'prod-5',
    name: 'Custom Birthday Memory Book',
    category: 'birthdaybook',
    price: 149,
    originalPrice: 300,
    // rating: 5.0,
    // reviewsCount: 87,
    isBestseller: true,
    isNew: true,
    isPersonalized: true,
    // offerBadge: 'Milestone',
    image: bb1,
    description: 'Personalized scrapbook journal loaded with photo slots, quotes, and birthday memory prompts.',
    material: 'Hardbound Kraft Paper Cover',
    deliveryTime: '48 Hours'
  },
  {
    id: 'prod-6',
    name: 'Satin Ribbon Rose Bouquet',
    category: 'bouquet',
    price: 99,
    // originalPrice: 799,
    // rating: 4.9,
    // reviewsCount: 110,
    isBestseller: true,
    isNew: false,
    isPersonalized: false,
    // offerBadge: 'Forever Flower',
    image: b6,
    description: 'Everlasting handcrafted rose bouquet made from silky pink satin ribbon that never fades.',
    material: 'Premium Satin Ribbon & Floral Wire',
    deliveryTime: '24 Hours'
  },
  {
    id: 'prod-7',
    name: 'Hand-drawn Charcoal Sketch',
    category: 'pencilart',
    price: 399,
    isBestseller: true,
    isNew: true,
    isPersonalized: true,
    image: draw1,
    description: 'Hyper-realistic custom portrait drawn by student artists from your reference photograph.',
    material: 'Derwent Graphite on Fabriano Paper',
    deliveryTime: '48-72 Hours'
  },
  {
    id: 'prod-8',
    name: 'Love Scroll in Glass Bottle',
    category: 'vintageletters',
    price: 399,
    originalPrice: 599,
    // rating: 4.9,
    // reviewsCount: 52,
    isBestseller: false,
    isNew: true,
    isPersonalized: true,
    // offerBadge: 'Memorable',
    image: l2,
    description: 'Miniature parchment letter tied with golden thread inside a corked glass bottle filled with red hearts.',
    material: 'Glass Bottle + Parchment Scroll',
    deliveryTime: '24 Hours'
  },
  {
    id: 'prod-9',
    name: 'Glowing LED Wooden Frame',
    category: 'photoframe',
    price: 1099,
    originalPrice: 1499,
    // rating: 5.0,
    // reviewsCount: 118,
    isBestseller: true,
    isNew: false,
    isPersonalized: true,
    // offerBadge: 'Warm LED',
    image: 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?q=80&w=800&auto=format&fit=crop',
    description: 'Custom acrylic photo panel mounted on warm LED glowing wooden base with USB power cable.',
    material: 'Acrylic + Beechwood LED Base',
    deliveryTime: '48 Hours'
  },
  {
    id: 'prod-10',
    name: 'Custom Accordion Photo Card',
    category: 'photocards',
    price: 349,
    isBestseller: false,
    isNew: true,
    isPersonalized: true,
    image: img3,
    description: 'Compact folding card that opens into an 8-photo memory stream with ribbon tie.',
    material: 'Matt Linen Paper',
    deliveryTime: '24 Hours'
  },
  {
    id: 'prod-11',
    name: 'Birthday Celebration Gift Card',
    category: 'giftcard',
    price: "Each card 20/-",
    isBestseller: false,
    isNew: false,
    isPersonalized: true,
    image: g2,
    description: 'Pop-up handcrafted birthday card with custom handwritten message space and secret voucher holder.',
    material: 'Textured Craft Cardboard',
    deliveryTime: '24 Hours'
  },
  {
    id: 'prod-12',
    name: 'Mini Pencil Portrait Frame',
    category: 'pencilart',
    price: 149,
    isBestseller: false,
    isNew: false,
    isPersonalized: true,
    image: draw2,
    description: 'Small 4x6 inch detailed pencil sketch presented in a desk-top wooden photo frame.',
    material: 'Pine Frame + Pencil Sketch',
    deliveryTime: '48 Hours'
  },
  {
    id: 'prod-13',
    name: 'Explosion Surprise Gift Box',
    category: 'birthdaybook',
    price: 79,
    originalPrice: 120,
    // rating: 5.0,
    // reviewsCount: 160,
    isBestseller: true,
    isNew: false,
    isPersonalized: true,
    // offerBadge: 'Surprise',
    image: bb2,
    description: 'Multi-layer handmade surprise box with 20+ photo slots, secret pockets, and center gift compartment.',
    material: '300GSM Craft Board',
    deliveryTime: '24-48 Hours'
  },
  {
    id: 'prod-14',
    name: 'Mini Dried Flower Bouquet',
    category: 'bouquet',
    price: 99,
    // originalPrice: 649,
    // rating: 4.8,
    // reviewsCount: 71,
    isBestseller: false,
    isNew: true,
    isPersonalized: false,
    // offerBadge: 'Aesthetic',
    image: img5,
    description: 'Aesthetic mini bunch of preserved baby breath flowers and dried lavender with jute wrap.',
    material: 'Natural Dried Flowers & Jute',
    deliveryTime: '24 Hours'
  },
  {
    id: 'prod-15',
    name: 'Personalized Photo Mug',
    category: 'photoframe',
    price: 399,
    originalPrice: 599,
    // rating: 5.0,
    // reviewsCount: 96,
    isBestseller: true,
    isNew: false,
    isPersonalized: true,
    // offerBadge: 'Hot Deal',
    image: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?q=80&w=800&auto=format&fit=crop',
    description: 'High quality ceramic mug printed with HD photo and custom quotes.',
    material: 'Premium Ceramic',
    deliveryTime: '24 Hours'
  },
  {
    id: 'prod-16',
    name: 'Personalized Photo Mug',
    category: 'bouquet',
    price: 99,
    // originalPrice: 599,
    // rating: 5.0,
    // reviewsCount: 96,
    isBestseller: true,
    isNew: false,
    isPersonalized: true,
    // offerBadge: 'Hot Deal',
    image: b3,
    description: 'High quality ceramic mug printed with HD photo and custom quotes.',
    material: 'Premium Ceramic',
    deliveryTime: '24 Hours'
  },
  {
    id: 'prod-17',
    name: 'Personalized Photo Mug',
    category: 'bouquet',
    price: 199,
    // originalPrice: 599,
    // rating: 5.0,
    // reviewsCount: 96,
    isBestseller: true,
    isNew: false,
    isPersonalized: true,
    // offerBadge: 'Hot Deal',
    image: b4,
    description: 'High quality ceramic mug printed with HD photo and custom quotes.',
    material: 'Premium Ceramic',
    deliveryTime: '24 Hours'
  },
  {
    id: 'prod-18',
    name: 'Personalized Photo Mug',
    category: 'bouquet',
    price: 199,
    // originalPrice: 599,
    // rating: 5.0,
    // reviewsCount: 96,
    isBestseller: true,
    isNew: false,
    isPersonalized: true,
    // offerBadge: 'Hot Deal',
    image: b5,
    description: 'High quality ceramic mug printed with HD photo and custom quotes.',
    material: 'Premium Ceramic',
    deliveryTime: '24 Hours'
  },{
    id: 'prod-19',
    name: 'Birthday Celebration Gift Card',
    category: 'giftcard',
    price: "Each card 20/-",
    // originalPrice: 299,
    // rating: 4.8,
    // reviewsCount: 64,
    isBestseller: false,
    isNew: false,
    isPersonalized: true,
    // offerBadge: 'Cute Design',
    image: g3,
    description: 'Pop-up handcrafted birthday card with custom handwritten message space and secret voucher holder.',
    material: 'Textured Craft Cardboard',
    deliveryTime: '24 Hours'
  },{
    id: 'prod-20',
    name: 'Birthday Celebration Gift Card',
    category: 'giftcard',
    price: "Each card 25/-",
    // originalPrice: 299,
    // rating: 4.8,
    // reviewsCount: 64,
    isBestseller: false,
    isNew: false,
    isPersonalized: true,
    // offerBadge: 'Cute Design',
    image: g4,
    description: 'Pop-up handcrafted birthday card with custom handwritten message space and secret voucher holder.',
    material: 'Textured Craft Cardboard',
    deliveryTime: '24 Hours'
  },{
    id: 'prod-21',
    name: 'Birthday Celebration Gift Card',
    category: 'giftcard',
    price: "Each card 20/-",
    // originalPrice: 299,
    // rating: 4.8,
    // reviewsCount: 64,
    isBestseller: false,
    isNew: false,
    isPersonalized: true,
    // offerBadge: 'Cute Design',
    image: g5,
    description: 'Pop-up handcrafted birthday card with custom handwritten message space and secret voucher holder.',
    material: 'Textured Craft Cardboard',
    deliveryTime: '24 Hours'
  },{
    id: 'prod-22',
    name: 'Birthday Celebration Gift Card',
    category: 'giftcard',
    price: "Each card 10/-",
    // originalPrice: 299,
    // rating: 4.8,
    // reviewsCount: 64,
    isBestseller: false,
    isNew: false,
    isPersonalized: true,
    // offerBadge: 'Cute Design',
    image: g6,
    description: 'Pop-up handcrafted birthday card with custom handwritten message space and secret voucher holder.',
    material: 'Textured Craft Cardboard',
    deliveryTime: '24 Hours'
  },{
    id: 'prod-23',
    name: 'Love Scroll in Glass Bottle',
    category: 'vintageletters',
    price: 199,
    // originalPrice: 250,
    // rating: 4.9,
    // reviewsCount: 52,
    isBestseller: false,
    isNew: true,
    isPersonalized: true,
    // offerBadge: 'Memorable',
    image: l3,
    description: 'Miniature parchment letter tied with golden thread inside a corked glass bottle filled with red hearts.',
    material: 'Glass Bottle + Parchment Scroll',
    deliveryTime: '24 Hours'
  },{
    id: 'prod-24',
    name: 'Love Scroll in Glass Bottle',
    category: 'vintageletters',
    price: 149,
    // originalPrice: 599,
    // rating: 4.9,
    // reviewsCount: 52,
    isBestseller: false,
    isNew: true,
    isPersonalized: true,
    // offerBadge: 'Memorable',
    image: l4,
    description: 'Miniature parchment letter tied with golden thread inside a corked glass bottle filled with red hearts.',
    material: 'Glass Bottle + Parchment Scroll',
    deliveryTime: '24 Hours'
  },{
    id: 'prod-25',
    name: 'Love Scroll in Glass Bottle',
    category: 'vintageletters',
    price: 99,
    // originalPrice: 300,
    // rating: 4.9,
    // reviewsCount: 52,
    isBestseller: false,
    isNew: true,
    isPersonalized: true,
    // offerBadge: 'Memorable',
    image: l5,
    description: 'Miniature parchment letter tied with golden thread inside a corked glass bottle filled with red hearts.',
    material: 'Glass Bottle + Parchment Scroll',
    deliveryTime: '24 Hours'
  },{
    id: 'prod-26',
    name: 'Custom Birthday Memory Book',
    category: 'birthdaybook',
    price: 99,
    originalPrice: 130,
    // rating: 5.0,
    // reviewsCount: 87,
    isBestseller: true,
    isNew: true,
    isPersonalized: true,
    // offerBadge: 'Milestone',
    image: bb3,
    description: 'Personalized scrapbook journal loaded with photo slots, quotes, and birthday memory prompts.',
    material: 'Hardbound Kraft Paper Cover',
    deliveryTime: '48 Hours'
  },{
    id: 'prod-27',
    name: 'Custom Birthday Memory Book',
    category: 'birthdaybook',
    price: 79,
    originalPrice: 150,
    // rating: 5.0,
    // reviewsCount: 87,
    isBestseller: true,
    isNew: true,
    isPersonalized: true,
    // offerBadge: 'Milestone',
    image: bb4,
    description: 'Personalized scrapbook journal loaded with photo slots, quotes, and birthday memory prompts.',
    material: 'Hardbound Kraft Paper Cover',
    deliveryTime: '48 Hours'
  },{
    id: 'prod-28',
    name: 'Custom Birthday Memory Book',
    category: 'birthdaybook',
    price: 149,
    originalPrice: 250,
    // rating: 5.0,
    // reviewsCount: 87,
    isBestseller: true,
    isNew: true,
    isPersonalized: true,
    // offerBadge: 'Milestone',
    image: bb5,
    description: 'Personalized scrapbook journal loaded with photo slots, quotes, and birthday memory prompts.',
    material: 'Hardbound Kraft Paper Cover',
    deliveryTime: '48 Hours'
  },{
    id: 'prod-29',
    name: 'Custom Birthday Memory Book',
    category: 'birthdaybook',
    price: 149,
    originalPrice: 250,
    // rating: 5.0,
    // reviewsCount: 87,
    isBestseller: true,
    isNew: true,
    isPersonalized: true,
    // offerBadge: 'Milestone',
    image: bb6,
    description: 'Personalized scrapbook journal loaded with photo slots, quotes, and birthday memory prompts.',
    material: 'Hardbound Kraft Paper Cover',
    deliveryTime: '48 Hours'
  },{
    id: 'prod-30',
    name: 'Custom Birthday Memory Book',
    category: 'birthdaybook',
    price: 249,
    originalPrice: 300,
    // rating: 5.0,
    // reviewsCount: 87,
    isBestseller: true,
    isNew: true,
    isPersonalized: true,
    // offerBadge: 'Milestone',
    image: img1,
    description: 'Personalized scrapbook journal loaded with photo slots, quotes, and birthday memory prompts.',
    material: 'Hardbound Kraft Paper Cover',
    deliveryTime: '48 Hours'
  },
  ,{
    id: 'prod-31',
    name: 'Custom Birthday Memory Book',
    category: 'personalized',
    price: 799,
    isBestseller: true,
    isNew: true,
    isPersonalized: true,
    image: personalizedgift,
    description: 'Personalized scrapbook journal loaded with photo slots, quotes, and birthday memory prompts.',
    material: 'Hardbound Kraft Paper Cover',
    deliveryTime: '48 Hours'
  },
  {
    id: 'prod-32',
    name: 'Hand-drawn Charcoal Sketch',
    category: 'pencilart',
    price: 199,
    isBestseller: true,
    isNew: true,
    isPersonalized: true,
    image: draw3,
    description: 'Hyper-realistic custom portrait drawn by student artists from your reference photograph.',
    material: 'Derwent Graphite on Fabriano Paper',
    deliveryTime: '48-72 Hours'
  },
  {
    id: 'prod-33',
    name: 'Memory map Art',
    category: 'pencilart',
    price: 299,
    isBestseller: true,
    isNew: true,
    isPersonalized: true,
    image: draw4,
    description: 'Hyper-realistic custom portrait drawn by student artists from your reference photograph.',
    material: 'Derwent Graphite on Fabriano Paper',
    deliveryTime: '48-72 Hours'
  },
  {
    id: 'prod-34',
    name: 'Satin Ribbon Rose Bouquet',
    category: 'bouquet',
    price: 99,
    // originalPrice: 799,
    // rating: 4.9,
    // reviewsCount: 110,
    isBestseller: true,
    isNew: false,
    isPersonalized: false,
    // offerBadge: 'Forever Flower',
    image: b20,
    description: 'Everlasting handcrafted rose bouquet made from silky pink satin ribbon that never fades.',
    material: 'Premium Satin Ribbon & Floral Wire',
    deliveryTime: '24 Hours'
  },
  {
    id: 'prod-35',
    name: 'Satin Ribbon Rose Bouquet',
    category: 'bouquet',
    price: 99,
    // originalPrice: 799,
    // rating: 4.9,
    // reviewsCount: 110,
    isBestseller: true,
    isNew: false,
    isPersonalized: false,
    // offerBadge: 'Forever Flower',
    image: b7,
    description: 'Everlasting handcrafted rose bouquet made from silky pink satin ribbon that never fades.',
    material: 'Premium Satin Ribbon & Floral Wire',
    deliveryTime: '24 Hours'
  },
  {
    id: 'prod-36',
    name: 'Satin Ribbon Rose Bouquet',
    category: 'bouquet',
    price: 99,
    // originalPrice: 799,
    // rating: 4.9,
    // reviewsCount: 110,
    isBestseller: true,
    isNew: false,
    isPersonalized: false,
    // offerBadge: 'Forever Flower',
    image: b8,
    description: 'Everlasting handcrafted rose bouquet made from silky pink satin ribbon that never fades.',
    material: 'Premium Satin Ribbon & Floral Wire',
    deliveryTime: '24 Hours'
  },
  {
    id: 'prod-37',
    name: 'Satin Ribbon Rose Bouquet',
    category: 'bouquet',
    price: 99,
    // originalPrice: 799,
    // rating: 4.9,
    // reviewsCount: 110,
    isBestseller: true,
    isNew: false,
    isPersonalized: false,
    // offerBadge: 'Forever Flower',
    image: b9,
    description: 'Everlasting handcrafted rose bouquet made from silky pink satin ribbon that never fades.',
    material: 'Premium Satin Ribbon & Floral Wire',
    deliveryTime: '24 Hours'
  },
  {
    id: 'prod-38',
    name: 'Satin Ribbon Rose Bouquet',
    category: 'bouquet',
    price: 99,
    // originalPrice: 799,
    // rating: 4.9,
    // reviewsCount: 110,
    isBestseller: true,
    isNew: false,
    isPersonalized: false,
    // offerBadge: 'Forever Flower',
    image: b10,
    description: 'Everlasting handcrafted rose bouquet made from silky pink satin ribbon that never fades.',
    material: 'Premium Satin Ribbon & Floral Wire',
    deliveryTime: '24 Hours'
  },
  {
    id: 'prod-39',
    name: 'Satin Ribbon Rose Bouquet',
    category: 'bouquet',
    price: 99,
    // originalPrice: 799,
    // rating: 4.9,
    // reviewsCount: 110,
    isBestseller: true,
    isNew: false,
    isPersonalized: false,
    // offerBadge: 'Forever Flower',
    image: b11,
    description: 'Everlasting handcrafted rose bouquet made from silky pink satin ribbon that never fades.',
    material: 'Premium Satin Ribbon & Floral Wire',
    deliveryTime: '24 Hours'
  },
  {
    id: 'prod-40',
    name: 'Satin Ribbon Rose Bouquet',
    category: 'bouquet',
    price: 99,
    // originalPrice: 799,
    // rating: 4.9,
    // reviewsCount: 110,
    isBestseller: true,
    isNew: false,
    isPersonalized: false,
    // offerBadge: 'Forever Flower',
    image: b12,
    description: 'Everlasting handcrafted rose bouquet made from silky pink satin ribbon that never fades.',
    material: 'Premium Satin Ribbon & Floral Wire',
    deliveryTime: '24 Hours'
  },
  {
    id: 'prod-41',
    name: 'Satin Ribbon Rose Bouquet',
    category: 'bouquet',
    price: 99,
    // originalPrice: 799,
    // rating: 4.9,
    // reviewsCount: 110,
    isBestseller: true,
    isNew: false,
    isPersonalized: false,
    // offerBadge: 'Forever Flower',
    image: b13,
    description: 'Everlasting handcrafted rose bouquet made from silky pink satin ribbon that never fades.',
    material: 'Premium Satin Ribbon & Floral Wire',
    deliveryTime: '24 Hours'
  },
  {
    id: 'prod-42',
    name: 'Satin Ribbon Rose Bouquet',
    category: 'bouquet',
    price: 99,
    // originalPrice: 799,
    // rating: 4.9,
    // reviewsCount: 110,
    isBestseller: true,
    isNew: false,
    isPersonalized: false,
    // offerBadge: 'Forever Flower',
    image: b14,
    description: 'Everlasting handcrafted rose bouquet made from silky pink satin ribbon that never fades.',
    material: 'Premium Satin Ribbon & Floral Wire',
    deliveryTime: '24 Hours'
  },
  {
    id: 'prod-43',
    name: 'Satin Ribbon Rose Bouquet',
    category: 'bouquet',
    price: 99,
    // originalPrice: 799,
    // rating: 4.9,
    // reviewsCount: 110,
    isBestseller: true,
    isNew: false,
    isPersonalized: false,
    // offerBadge: 'Forever Flower',
    image: b15,
    description: 'Everlasting handcrafted rose bouquet made from silky pink satin ribbon that never fades.',
    material: 'Premium Satin Ribbon & Floral Wire',
    deliveryTime: '24 Hours'
  },
  {
    id: 'prod-44',
    name: 'Satin Ribbon Rose Bouquet',
    category: 'bouquet',
    price: 99,
    // originalPrice: 799,
    // rating: 4.9,
    // reviewsCount: 110,
    isBestseller: true,
    isNew: false,
    isPersonalized: false,
    // offerBadge: 'Forever Flower',
    image: b16,
    description: 'Everlasting handcrafted rose bouquet made from silky pink satin ribbon that never fades.',
    material: 'Premium Satin Ribbon & Floral Wire',
    deliveryTime: '24 Hours'
  },
  {
    id: 'prod-45',
    name: 'Satin Ribbon Rose Bouquet',
    category: 'bouquet',
    price: 99,
    // originalPrice: 799,
    // rating: 4.9,
    // reviewsCount: 110,
    isBestseller: true,
    isNew: false,
    isPersonalized: false,
    // offerBadge: 'Forever Flower',
    image: b17,
    description: 'Everlasting handcrafted rose bouquet made from silky pink satin ribbon that never fades.',
    material: 'Premium Satin Ribbon & Floral Wire',
    deliveryTime: '24 Hours'
  },
  {
    id: 'prod-46',
    name: 'Satin Ribbon Rose Bouquet',
    category: 'bouquet',
    price: 99,
    // originalPrice: 799,
    // rating: 4.9,
    // reviewsCount: 110,
    isBestseller: true,
    isNew: false,
    isPersonalized: false,
    // offerBadge: 'Forever Flower',
    image: b18,
    description: 'Everlasting handcrafted rose bouquet made from silky pink satin ribbon that never fades.',
    material: 'Premium Satin Ribbon & Floral Wire',
    deliveryTime: '24 Hours'
  },
  {
    id: 'prod-47',
    name: 'Satin Ribbon Rose Bouquet',
    category: 'bouquet',
    price: 99,
    // originalPrice: 799,
    // rating: 4.9,
    // reviewsCount: 110,
    isBestseller: true,
    isNew: false,
    isPersonalized: false,
    // offerBadge: 'Forever Flower',
    image: b19,
    description: 'Everlasting handcrafted rose bouquet made from silky pink satin ribbon that never fades.',
    material: 'Premium Satin Ribbon & Floral Wire',
    deliveryTime: '24 Hours'
  },{
    id: 'prod-45',
    name: 'Handmade Love Letter',
    category: 'vintageletters',
    price: 79,
    isBestseller: true,
    isNew: false,
    isPersonalized: true,
    image: l10,
    description: 'A beautiful handwritten romantic love letter presented on elegant paper with decorative details and a charming vintage aesthetic.',
    material: 'Premium Textured Paper + Decorative Elements',
    deliveryTime: '24 Hours'
},
{
    id: 'prod-46',
    name: 'Vintage Scroll Love Letter',
    category: 'vintageletters',
    price: 99,
    isBestseller: false,
    isNew: true,
    isPersonalized: true,
    image: l11,
    description: 'A timeless handwritten message presented as a rolled vintage parchment scroll, tied beautifully with a rustic string and personalized tag.',
    material: 'Aged Parchment Paper + Twine Ribbon',
    deliveryTime: '24 Hours'
},
{
    id: 'prod-47',
    name: 'Antique Aged Parchment Letter',
    category: 'vintageletters',
    price: 89,
    isBestseller: false,
    isNew: false,
    isPersonalized: true,
    image: l12,
    description: 'A beautifully aged parchment-style handwritten letter with rustic burnt edges and an antique appearance.',
    material: 'Aged Parchment Paper',
    deliveryTime: '24 Hours'
},
{
    id: 'prod-48',
    name: 'Personalized Birthday Scrapbook',
    category: 'vintageletters',
    price: 199,
    isBestseller: true,
    isNew: false,
    isPersonalized: true,
    image: l13,
    description: 'A creative handmade birthday scrapbook featuring photographs, personalized messages, illustrations and decorative elements to preserve beautiful memories.',
    material: 'Premium Craft Paper + Photographs + Decorative Elements',
    deliveryTime: '24 Hours'
},
{
    id: 'prod-49',
    name: 'Butterfly Theme Handmade Letter',
    category: 'vintageletters',
    price: 79,
    isBestseller: false,
    isNew: true,
    isPersonalized: true,
    image: l14,
    description: 'A heartfelt handwritten letter decorated with beautiful butterfly illustrations, floral designs and delicate artistic details.',
    material: 'Premium Textured Paper + Decorative Stickers',
    deliveryTime: '24 Hours'
},
{
    id: 'prod-50',
    name: 'Birthday Surprise Memory Gift',
    category: 'vintageletters',
    price: 149,
    isBestseller: true,
    isNew: false,
    isPersonalized: true,
    image: l15,
    description: 'A special birthday gift arrangement featuring a personalized handwritten letter, photographs, decorative cards and a beautiful presentation.',
    material: 'Premium Paper + Photographs + Decorative Accessories',
    deliveryTime: '24 Hours'
},
{
    id: 'prod-51',
    name: 'Classic Handmade Memory Letter',
    category: 'vintageletters',
    price: 89,
    isBestseller: false,
    isNew: true,
    isPersonalized: true,
    image: l16,
    description: 'A thoughtful handwritten letter on vintage-inspired paper with elegant borders and decorative details, perfect for expressing your feelings.',
    material: 'Premium Letter Paper + Decorative Elements',
    deliveryTime: '24 Hours'
},
{
    id: 'prod-52',
    name: 'Personalized Memory Scrapbook',
    category: 'vintageletters',
    price: 179,
    isBestseller: true,
    isNew: false,
    isPersonalized: true,
    image: l17,
    description: 'A beautiful handmade memory scrapbook featuring photographs, personalized notes, creative illustrations and decorative paper designs.',
    material: 'Premium Scrapbook Paper + Photographs + Decorative Elements',
    deliveryTime: '24 Hours'
},
{
    id: 'prod-53',
    name: 'Elegant Black Personalized Letter',
    category: 'vintageletters',
    price: 99,
    isBestseller: false,
    isNew: true,
    isPersonalized: true,
    image: l18,
    description: 'An elegant personalized handwritten letter on premium black paper, featuring beautiful white floral artwork and artistic lettering.',
    material: 'Black Premium Paper + White Decorative Ink',
    deliveryTime: '24 Hours'
},
{
    id: 'prod-54',
    name: '6 Feet letter',
    category: 'vintageletters',
    price: 399,
    isBestseller: false,
    isNew: true,
    isPersonalized: true,
    image: l19,
    description: 'A creative foldable memory strip featuring multiple photographs, personalized messages and colorful decorative elements to surprise your loved ones.',
    material: 'Premium Craft Paper + Photographs + Decorative Elements',
    deliveryTime: '24 Hours'
}
  
];

export const HERO_SLIDES = [
  {
    id: 1,
    title: 'Make Every Moment Special',
    subtitle: 'Personalized gifts, handwritten letters, and custom photo frames crafted with love for all of life\'s special moments.',
    primaryCta: 'Explore Products',
    secondaryCta: 'Shop Categories',
    bgImage: 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?q=80&w=1600&auto=format&fit=crop'
  }
];

export const REVIEWS = [
  {
    id: 1,
    name: 'Priya Sharma',
    role: 'Verified Student Buyer',
    // rating: 5,
    // comment: 'The handwritten vintage letter was so emotional and beautiful! Jnapika delivered it right to our hostel in 24 hours.',
    avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?q=80&w=200&auto=format&fit=crop'
  },
  {
    id: 2,
    name: 'Rahul Mehta',
    role: 'Verified Buyer',
    // rating: 5,
    // comment: 'The charcoal sketch framed art turned out way beyond expectations. Incredible student artistry!',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=200&auto=format&fit=crop'
  },
  {
    id: 3,
    name: 'Ananya Verma',
    role: 'Verified Student Buyer',
    // rating: 5,
    // comment: 'Ordered the Polaroid mini photo cards with fairy lights for my bestie\'s birthday. She absolutely loved it!',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=200&auto=format&fit=crop'
  }
];

export const INSTAGRAM_POSTS = [
  {
    id: 1,
    image: 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?q=80&w=600&auto=format&fit=crop',
    likes: '342',
    caption: 'Explosion box hamper'
  },
  {
    id: 2,
    image: img6,
    likes: '518',
    caption: 'Wax sealed vintage letters'
  },
  {
    id: 3,
    image: 'https://images.unsplash.com/photo-1518199266791-5375a83190b7?q=80&w=600&auto=format&fit=crop',
    likes: '429',
    caption: 'Memories scrapbook'
  },
  {
    id: 4,
    image: img3,
    likes: '289',
    caption: 'Polaroid mini cards'
  },
  {
    id: 5,
    image: img5,
    likes: '390',
    caption: 'Satin ribbon rose bouquet'
  },
  {
    id: 6,
    image: draw2,
    likes: '450',
    caption: 'Custom pencil portrait sketch'
  }
];

export const STORE_INFO = {
  name: 'Jnapika',
  ownerWhatsApp: '919876543210',
  ownerPhone: '+91 98765 43210',
  ownerEmail: 'orders@jnapika.com',
  location: 'Campus Student Center, Block B, Room 104',
  instagram: 'https://instagram.com/jnapika.gifts',
  facebook: 'https://facebook.com/jnapika.official',
  twitter: 'https://twitter.com/jnapika_gifts',
  pinterest: 'https://pinterest.com/jnapika_keepsakes',
  motto: 'To make your loved ones happier with handcrafted gifts and timeless memories.'
};
