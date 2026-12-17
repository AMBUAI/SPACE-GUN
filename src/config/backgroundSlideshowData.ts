export interface BackgroundSlidePhoto {
  id: string;
  src: string;
  alt: string;
}

/**
 * User-supplied space background photographs extracted and stored locally in /public/assets/backgrounds/.
 */
export const BACKGROUND_SLIDESHOW_PHOTOS: BackgroundSlidePhoto[] = [
  {
    id: 'bg-01',
    src: '/assets/backgrounds/bg_01.jpg',
    alt: 'Eagle Nebula Pillars of Creation',
  },
  {
    id: 'bg-02',
    src: '/assets/backgrounds/bg_02.jpg',
    alt: 'Sombrero Galaxy M104',
  },
  {
    id: 'bg-03',
    src: '/assets/backgrounds/bg_03.jpg',
    alt: 'Butterfly Nebula NGC 6302',
  },
  {
    id: 'bg-04',
    src: '/assets/backgrounds/bg_04.jpg',
    alt: 'Planetary Nebula NGC 2346',
  },
  {
    id: 'bg-05',
    src: '/assets/backgrounds/bg_05.webp',
    alt: 'Astronaut Untethered Spacewalk Above Earth',
  },
  {
    id: 'bg-06',
    src: '/assets/backgrounds/bg_06.jpg',
    alt: 'Earthrise Over the Lunar Horizon',
  },
  {
    id: 'bg-07',
    src: '/assets/backgrounds/bg_07.jpg',
    alt: 'Black Hole Accretion Disk and Planet',
  },
  {
    id: 'bg-08',
    src: '/assets/backgrounds/bg_08.jpg',
    alt: 'Endurance Spacecraft Approaching Wormhole',
  },
  {
    id: 'bg-09',
    src: '/assets/backgrounds/bg_09.webp',
    alt: 'Helix Nebula Eye of God',
  },
  {
    id: 'bg-10',
    src: '/assets/backgrounds/bg_10.jpg',
    alt: 'Astronaut Floating Above Earth Horizon',
  },
  {
    id: 'bg-11',
    src: '/assets/backgrounds/bg_11.jpg',
    alt: 'Supermassive Black Hole Accretion Disk and Relativistic Jet',
  },
];
