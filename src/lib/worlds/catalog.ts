/**
 * The nine levels as people see them: names, stories, tricks, monsters and the
 * critters they free, in English and Spanish. The rules are in across-levels.ts,
 * climb.ts, quilt.ts and pinata.ts. Which ones are out is in release.ts.
 *
 * Rules for the words: plain, sixth-grade level. Never name another game, film
 * or studio. Spanish was written by Claude and needs a neighbor's review.
 */
import type { L } from '../data/types';
import type { PlaceId } from '../quest/places';
import { WORLD_IDS, type WorldId } from './types';

/** Which buttons a level has under the picture. `aim` is Piñata Drop: turn, swap, toss. `none` is the quilt, where you touch the picture itself. */
export type ButtonSet = { act: boolean; run: boolean; kind?: 'aim' | 'none' };

export type WorldInfo = {
  id: WorldId;
  n: number;
  title: L;
  /** Where on the storybook map it opens. */
  place: PlaceId;
  /** How it is drawn. */
  look: L;
  story: L;
  trick: L;
  monster: L;
  tip: L;
  /** Field guide animals it frees. Wild ones only, never pets. */
  critters: string[];
  buttons: ButtonSet;
  /** The bar above the game: background, words, and hearts. Checked for contrast in tests. */
  colors: { bar: string; on: string; accent: string };
};

const info: Record<WorldId, Omit<WorldInfo, 'id' | 'n'>> = {
  ink: {
    title: { en: 'Wet Ink', es: 'Tinta Fresca' },
    place: 'bridge',
    look: { en: 'Pen and watercolor', es: 'Pluma y acuarela' },
    story: { en: 'The Big Smudge drank all the color out of the bridge. Run, and the color comes back behind you.', es: 'El Gran Manchón se bebió todo el color del puente. Corra, y el color regresa detrás de usted.' },
    trick: { en: 'Where the bridge is broken, tap Paint to draw the missing piece. Swing your brush to splash the ghouls.', es: 'Donde el puente está roto, toque Pintar para dibujar el pedazo que falta. Dé un brochazo para salpicar a los espantos.' },
    monster: { en: 'The Big Smudge', es: 'El Gran Manchón' },
    tip: { en: 'Step away from the ring on the ground. When its arm gets stuck, swing at it.', es: 'Aléjese del círculo en el suelo. Cuando se le atore el brazo, dele un brochazo.' },
    critters: ['cottontail'],
    buttons: { act: true, run: true },
    colors: { bar: '#1d1729', on: '#fffaf0', accent: '#ffcf2e' },
  },
  cartoon: {
    title: { en: 'Midnight Matinee', es: 'Función de Medianoche' },
    place: 'frontier',
    look: { en: '1930s-style cartoon', es: 'Caricatura al estilo de los años 30' },
    story: { en: 'At night the trees dance and the moon winks. The Gramoghoul plays so loud that no rabbit can sleep.', es: 'De noche los árboles bailan y la luna guiña el ojo. El Gramoespanto toca tan fuerte que ningún conejo puede dormir.' },
    trick: { en: 'Jump when a bulb lights up and you jump higher. The piano keys come and go with the beat.', es: 'Salte cuando se encienda un foco y saltará más alto. Las teclas de piano aparecen y desaparecen con el ritmo.' },
    monster: { en: 'The Gramoghoul', es: 'El Gramoespanto' },
    tip: { en: 'Jump over the notes. When it runs out of breath, hop on the record and run to the right.', es: 'Salte las notas. Cuando se quede sin aire, súbase al disco y corra a la derecha.' },
    critters: ['cottontail'],
    buttons: { act: false, run: true },
    colors: { bar: '#14110d', on: '#fffdf4', accent: '#ddd4bf' },
  },
  climb: {
    title: { en: 'The 8-Bit Climb', es: 'La Subida de 8 Bits' },
    place: 'signpost',
    look: { en: '1980s-style pixel game', es: 'Juego de píxeles al estilo de los años 80' },
    story: { en: 'Somebody switched off the moonlight tower. Climb to the top and turn the lights back on for the bats.', es: 'Alguien apagó la torre de luz de luna. Suba hasta arriba y vuelva a encender las luces para los murciélagos.' },
    trick: { en: 'Jump up from beam to beam. The left and right sides of the screen connect.', es: 'Salte hacia arriba de viga en viga. Los lados izquierdo y derecho de la pantalla se conectan.' },
    monster: { en: 'Blackout', es: 'Apagón' },
    tip: { en: 'It squashes down right before it hops. Land on its hat.', es: 'Se aplasta justo antes de saltar. Cáigale en el sombrero.' },
    critters: ['bat'],
    buttons: { act: false, run: true },
    colors: { bar: '#000000', on: '#ffffff', accent: '#fcd800' },
  },
  poster: {
    title: { en: 'Rush Hour', es: 'Hora Pico' },
    place: 'roaringwall',
    look: { en: 'Three-ink concert poster', es: 'Cartel de concierto a tres tintas' },
    story: { en: 'The traffic is so loud you can ride on it. Every honk is a word, and every word is a piece of road.', es: 'El tráfico hace tanto ruido que se puede andar encima. Cada pitido es una palabra, y cada palabra es un pedazo de calle.' },
    trick: { en: 'The board rolls by itself. You only need Jump.', es: 'La patineta avanza sola. Solo necesita Saltar.' },
    monster: { en: 'Gridlock', es: 'El Embotellamiento' },
    tip: { en: 'Ride up the stairs of letters and jump into the red light. Three green lights and everyone goes.', es: 'Suba por la escalera de letras y salte al semáforo en rojo. Con tres luces verdes, todos avanzan.' },
    critters: ['raccoon'],
    buttons: { act: false, run: false },
    colors: { bar: '#1c1638', on: '#ffe3a8', accent: '#ff6a4d' },
  },
  paper: {
    title: { en: 'Paper Creek', es: 'Arroyo de Papel' },
    place: 'creek',
    look: { en: 'Pop-up book', es: 'Libro desplegable' },
    story: { en: 'The creek has folded itself into a pop-up book. Somewhere in its pages, a heron is stuck.', es: 'El arroyo se dobló y se volvió un libro desplegable. Entre sus páginas quedó atrapada una garza.' },
    trick: { en: 'Tap Hop to cross to the other page and back. Pull the yellow tabs to pop things up.', es: 'Toque Cruzar para pasar a la otra página y volver. Jale las pestañas amarillas para levantar cosas.' },
    monster: { en: 'The Fortune Teller', es: 'El Adivino de Papel' },
    tip: { en: 'Red teeth show the page it will bite. Hop to the other one. Then pull its yellow tab.', es: 'Los dientes rojos muestran la página que va a morder. Cruce a la otra. Luego jale su pestaña amarilla.' },
    critters: ['heron', 'monarch'],
    buttons: { act: true, run: true },
    colors: { bar: '#3a1a4a', on: '#fff3d6', accent: '#ffcf4d' },
  },
  anime: {
    title: { en: 'The Blue Norther', es: 'El Norte Azul' },
    place: 'lookout',
    look: { en: 'Anime', es: 'Anime' },
    story: { en: 'A cold front is rolling over Lookout Hill, and it has a face. The birds need to get home.', es: 'Un frente frío viene sobre el Cerro del Mirador, y tiene cara. Los pájaros necesitan volver a casa.' },
    trick: { en: 'Hold Jump in the air to glide. Warm air lifts you up. Wait for the wind to blow your way.', es: 'Mantenga Saltar en el aire para planear. El aire cálido lo levanta. Espere a que el viento sople a su favor.' },
    monster: { en: 'The Norther', es: 'El Norte' },
    tip: { en: 'Step out of the glowing rings. When the warm air rises, ride it straight up.', es: 'Sálgase de los círculos brillantes. Cuando suba el aire cálido, déjese llevar hasta arriba.' },
    critters: ['cardinal', 'bluejay'],
    buttons: { act: false, run: true },
    colors: { bar: '#0a0f30', on: '#ffffff', accent: '#8fe6ff' },
  },
  quilt: {
    title: { en: 'The Quilting Bee', es: 'La Colcha de Todos' },
    place: 'lookout',
    look: { en: 'Felt, yarn and buttons', es: 'Fieltro, estambre y botones' },
    story: { en: 'Someone left a quilt out on Lookout Hill, and the old yarn woke up. The tangles want to pull it apart. Sew your friends on and hold them back until morning.', es: 'Alguien dejó una colcha en la loma y el estambre viejo despertó. Los enredos quieren deshacerla. Cosa a sus amigos en ella y deténgalos hasta que amanezca.' },
    trick: { en: 'Tap a card, then tap a square to sew that critter on. Or drag the card there.', es: 'Toque una tarjeta y luego un cuadro para coser ahí al animalito. O arrastre la tarjeta hasta ahí.' },
    monster: { en: 'The Big Snarl', es: 'El Gran Enredo' },
    tip: { en: 'Sew rabbits in the strips right under it. If its yarn drops over a friend, tap the knots three times.', es: 'Cosa conejos en las tiras que le quedan debajo. Si su estambre atrapa a un amigo, toque los nudos tres veces.' },
    critters: ['bumblebee'],
    buttons: { act: false, run: false, kind: 'none' },
    colors: { bar: '#1b2050', on: '#fff6e4', accent: '#f6c65a' },
  },
  pinata: {
    title: { en: 'Piñata Drop', es: 'Lluvia de Piñatas' },
    place: 'signpost',
    look: { en: 'Cut paper and party lights', es: 'Papel picado y luces de fiesta' },
    story: { en: 'The party shop is closed, and the Wet Blanket locked up the grackles so nobody can sing. Toss piñatas, make it rain candy, and get the party going again.', es: 'La tienda de fiestas está cerrada, y el Aguafiestas encerró a los zanates para que nadie cante. Lance piñatas, haga llover dulces y que siga la fiesta.' },
    trick: { en: 'Slide your finger over the picture to aim. Let go to toss. Three of a kind burst, and whatever hung from them falls.', es: 'Deslice el dedo sobre el dibujo para apuntar. Suelte para lanzar. Tres iguales se rompen, y lo que colgaba de ellas se cae.' },
    monster: { en: 'The Wet Blanket', es: 'El Aguafiestas' },
    tip: { en: 'He holds on to the piñatas. Burst the ones above him and he drops into the candy. To dry a wet one, burst something next to it.', es: 'Se agarra de las piñatas. Rompa las que tiene arriba y caerá en los dulces. Para secar una mojada, rompa algo a su lado.' },
    critters: ['grackle'],
    buttons: { act: true, run: true, kind: 'aim' },
    colors: { bar: '#2a1240', on: '#fff3e0', accent: '#ffc845' },
  },
  finale: {
    title: { en: 'The Iron Triceratops', es: 'El Triceratops de Hierro' },
    place: 'statue',
    look: { en: 'Pixel art with real light', es: 'Arte de píxeles con luz de verdad' },
    story: { en: 'Night falls and the statue opens its eyes. A ghoul is driving it, and our friends are locked inside.', es: 'Cae la noche y la estatua abre los ojos. Un espanto la maneja, y nuestros amigos están encerrados adentro.' },
    trick: { en: 'Cracked planks fall after a moment, so keep moving. The swing goes up and down.', es: 'Las tablas agrietadas se caen al rato, así que no se detenga. El columpio sube y baja.' },
    monster: { en: 'The Iron Triceratops', es: 'El Triceratops de Hierro' },
    tip: { en: 'Stand on a big stone and let the statue crash into it. Then run up its back to the arrow.', es: 'Súbase a una piedra grande y deje que la estatua choque con ella. Luego corra por su lomo hasta la flecha.' },
    critters: ['raccoon', 'cottontail', 'cardinal', 'bluejay'],
    buttons: { act: false, run: true },
    colors: { bar: '#1d1636', on: '#fff0cf', accent: '#ffa04d' },
  },
};

export const WORLDS: WorldInfo[] = WORLD_IDS.map((id, i) => ({ id, n: i + 1, ...info[id] }));
export const worldInfo = (id: WorldId): WorldInfo => WORLDS[WORLD_IDS.indexOf(id)];
/** How many things there are to find in every level. */
export const FINDS = 6;
