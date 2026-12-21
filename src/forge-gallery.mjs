const galleryDirectory = '/images/proxies/galeria/';

export const forgePhotos = [
  { file: '146c7ebf-5358-45d6-b5ac-3a03c5464091.jpg', width: 720, height: 1280, thumb: true, name: 'Finale of Devastation' },
  { file: '29eeacde-801f-4876-b331-2f7593bce84e.jpg', width: 720, height: 1280, thumb: true, name: 'Imperial Seal' },
  { file: '2e4cc766-5e42-42e3-b0eb-8d981e85af31.jpg', width: 720, height: 1280, thumb: true, name: 'Silence' },
  { file: '529272da-56a9-4f6d-9208-d9b364a2168c.jpg', width: 720, height: 1280, thumb: true, name: 'Deflecting Swat' },
  { file: '7fdc72c5-b40d-408d-8b03-82edb45589ca.jpg', width: 720, height: 1280, thumb: true, name: 'The Great Henge' },
  { file: '8276c582-0b1d-41c3-af32-541c9b2d37c8.jpg', width: 720, height: 1280, thumb: true, name: 'Seedborn Muse' },
  { file: 'e6924b6d-a50c-4b74-b311-c9b9c825a157.jpg', width: 720, height: 1280, thumb: true, name: 'Underworld Breach' },
].map(photo => ({
  ...photo,
  src: galleryDirectory + photo.file.split('/').map(encodeURIComponent).join('/'),
  thumbnail: photo.thumb ? galleryDirectory + 'thumbs/' + encodeURIComponent(photo.file.replace(/\.[^.]+$/, '.webp')) : undefined,
  alt: photo.alt ?? 'Proxy de ' + photo.name + ' sostenido en una mano',
}));
