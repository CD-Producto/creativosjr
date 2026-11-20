// Genera inventario.json y los CSV a partir de esta lista.
// "nuevo" = idea agregada por nosotros (no estaba en la biblioteca original).
import fs from 'node:fs';

const slug = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// [titulo, variantes?, "nuevo"?]
const personajes = {
    'Mascota': [['Mascota de la marca', 1, 'nuevo']],
    'Animales': [
        ['Perro'], ['Gato', 1, 'nuevo'], ['Conejo'], ['Gallina'], ['Cerdo'], ['Caballo'], ['Vaca', 1, 'nuevo'],
        ['Cebra'], ['Mono'], ['Elefante'], ['Jirafa'], ['León', 1, 'nuevo'], ['Camello'], ['Oso polar'],
        ['Pingüino'], ['Pájaro'], ['Pato'], ['Murciélago'], ['Mariposa'], ['Mosca'], ['Serpiente'],
        ['Lagartija'], ['Rana'], ['Tortuga', 1, 'nuevo'], ['Dinosaurio', 1, 'nuevo']
    ],
    'Animales del mar': [
        ['Pez', 2], ['Ballena'], ['Cangrejo'], ['Caballito de mar'], ['Estrella de mar'],
        ['Pulpo', 1, 'nuevo'], ['Tiburón', 1, 'nuevo']
    ],
    'Personas': [
        ['Niña', 4], ['Niño', 4], ['Chica adolescente', 4], ['Chico adolescente', 4], ['Bebé'],
        ['Mamá'], ['Papá'], ['Abuela'], ['Abuelo'], ['Granjera'], ['Granjero'],
        ['Niña con ropa de nieve'], ['Maestra', 1, 'nuevo'], ['Doctor', 1, 'nuevo'], ['Bombero', 1, 'nuevo'],
        ['Chef', 1, 'nuevo']
    ],
    'Fantasía': [
        ['Dragón'], ['Hada'], ['Mago'], ['Robot', 1, 'nuevo'], ['Unicornio', 1, 'nuevo'],
        ['Monstruo amigable', 1, 'nuevo'], ['Fantasma amigable', 1, 'nuevo'], ['Sirena', 1, 'nuevo'],
        ['Pirata', 1, 'nuevo'], ['Caballero', 1, 'nuevo'], ['Princesa', 1, 'nuevo']
    ],
    'Espacio': [
        ['Astronauta'], ['Cohete'], ['Sol'], ['Luna llena'], ['Luna creciente'], ['Tierra'], ['Planeta'],
        ['Estrella', 3], ['Estrella fugaz'], ['Extraterrestre', 1, 'nuevo'], ['Platillo volador', 1, 'nuevo']
    ],
    'Deportes': [
        ['Ciclista', 2], ['Remero'], ['Buzo'], ['Pelota'], ['Pelota de básquet'], ['Pelota de fútbol'],
        ['Arco de fútbol'], ['Aro de básquet', 1, 'nuevo'], ['Patineta', 1, 'nuevo']
    ],
    'Comida': [
        ['Manzana'], ['Durazno'], ['Torta de cumpleaños'], ['Banana', 1, 'nuevo'], ['Sandía', 1, 'nuevo'],
        ['Zanahoria', 1, 'nuevo'], ['Pizza', 1, 'nuevo'], ['Helado', 1, 'nuevo'], ['Galleta', 1, 'nuevo'],
        ['Hamburguesa', 1, 'nuevo']
    ],
    'Vehículos': [
        ['Auto con conductor', 2], ['Autobús'], ['Avión con piloto'], ['Velero'], ['Bote de remos'],
        ['Tren', 1, 'nuevo'], ['Helicóptero', 1, 'nuevo'], ['Camión de bomberos', 1, 'nuevo'],
        ['Globo aerostático', 1, 'nuevo']
    ],
    'Naturaleza y clima': [
        ['Árbol', 4], ['Planta'], ['Pasto alto'], ['Cactus'], ['Narcisos'], ['Margarita', 3], ['Tulipán'],
        ['Ramo de flores'], ['Hongo'], ['Nube'], ['Nube de tormenta'], ['Tornado'], ['Arcoíris', 1, 'nuevo'],
        ['Roca', 1, 'nuevo']
    ],
    'Edificios': [
        ['Casa', 4], ['Edificio de departamentos'], ['Escuela'], ['Tienda'], ['Granero'], ['Fuerte'],
        ['Castillo'], ['Iglú'], ['Cerca'], ['Buzón'], ['Hospital', 1, 'nuevo']
    ],
    'Objetos': [
        ['Cama'], ['Mesa de luz'], ['Banquito'], ['Mesa'], ['Silla', 1, 'nuevo'], ['Lámpara', 1, 'nuevo'],
        ['Regalo', 1, 'nuevo'], ['Mochila', 1, 'nuevo'], ['Libro', 1, 'nuevo'], ['Cofre del tesoro', 1, 'nuevo'],
        ['Llave', 1, 'nuevo'], ['Globo', 1, 'nuevo']
    ]
};

const fondos = {
    'Ciudad y campo': [['Granja'], ['Parque'], ['Barrio'], ['Ciudad'], ['Plaza de juegos', 1, 'nuevo'], ['Calle con semáforo', 1, 'nuevo']],
    'Interiores': [
        ['Aula'], ['Biblioteca'], ['Teatro'], ['Gimnasio', 2], ['Dormitorio'], ['Habitación vacía'],
        ['Cocina', 1, 'nuevo'], ['Living', 1, 'nuevo']
    ],
    'Estaciones': [['Primavera'], ['Verano'], ['Otoño'], ['Invierno']],
    'Agua': [
        ['Río'], ['Lago'], ['Playa de día'], ['Playa al atardecer'], ['Playa de noche'], ['Fondo del mar'],
        ['Barco pirata', 1, 'nuevo']
    ],
    'Paisajes del mundo': [['Bosque'], ['Selva'], ['Sabana'], ['Desierto'], ['Ártico'], ['Montañas', 1, 'nuevo']],
    'Fantasía': [['Castillo encantado', 1, 'nuevo'], ['Bosque mágico', 1, 'nuevo'], ['Cueva del dragón', 1, 'nuevo']],
    'Espacio': [['Espacio'], ['Superficie de la Luna'], ['Planeta extraño', 1, 'nuevo'], ['Nave por dentro', 1, 'nuevo']],
    'Deportes': [['Cancha de fútbol', 1, 'nuevo'], ['Cancha de básquet', 1, 'nuevo']]
};

function build (tree, prefix) {
    return Object.entries(tree).map(([categoria, items]) => ({
        categoria,
        id: slug(categoria),
        elementos: items.map(([titulo, variantes = 1, origen]) => Object.assign(
            {titulo, archivo: prefix + '-' + slug(categoria) + '-' + slug(titulo)},
            variantes > 1 ? {variantes} : {},
            {origen: origen === 'nuevo' ? 'nuevo' : 'scratchjr'}
        ))
    }));
}

const data = {
    descripcion: 'Lista de personajes y fondos a dibujar. "origen: scratchjr" = idea tomada de la biblioteca ' +
        'original (solo el concepto, no el dibujo); "nuevo" = idea agregada. "variantes" = cuántas versiones ' +
        'distintas hacer (ej. 4 niñas diferentes).',
    personajes: build(personajes, 'p'),
    fondos: build(fondos, 'f')
};
fs.writeFileSync('inventario.json', JSON.stringify(data, null, 2) + '\n');

// Tablas para pegar en una hoja de calculo (una fila por imagen)
const rows = (groups) => [['Categoría', 'Título', 'Variantes', 'Origen', 'Archivo']].concat(
    ...groups.map((g) => g.elementos.map((e) => [g.categoria, e.titulo, e.variantes || 1,
        e.origen === 'nuevo' ? 'Nuevo' : 'ScratchJr', e.archivo]))
);
fs.writeFileSync('tablas.json', JSON.stringify({personajes: rows(data.personajes), fondos: rows(data.fondos)}));

const count = (groups, origen) => groups.reduce((n, g) => n + g.elementos
    .filter((e) => !origen || e.origen === origen)
    .reduce((m, e) => m + (e.variantes || 1), 0), 0);
console.log(`personajes: ${count(data.personajes)} imagenes (${count(data.personajes, 'nuevo')} nuevas)`);
console.log(`fondos: ${count(data.fondos)} imagenes (${count(data.fondos, 'nuevo')} nuevas)`);

