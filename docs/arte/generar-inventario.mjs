// Genera inventario.json y tablas.json (filas para la hoja de calculo) a partir
// de esta lista. Uso: node generar-inventario.mjs
//
// Pocas categorias a proposito: la app la usan ninos de 5 a 7 anos y cada
// categoria es un boton con icono en la barra de la biblioteca ("Todos" se
// agrega aparte). Cada categoria tiene a lo sumo unas 35 imagenes.
import fs from 'node:fs';

const slug = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// Cada elemento: [titulo, variantes?, origen?]
// origen 'nuevo' = idea agregada por nosotros (no estaba en la biblioteca original).
const N = 'nuevo';

const personajes = {
    'Animales': [
        ['Perro'], ['Gato', 1, N], ['Conejo'], ['Gallina'], ['Cerdo'], ['Caballo'], ['Vaca', 1, N],
        ['Cebra'], ['Mono'], ['Elefante'], ['Jirafa'], ['León', 1, N], ['Camello'], ['Oso polar'],
        ['Pingüino'], ['Pájaro'], ['Pato'], ['Murciélago'], ['Mariposa'], ['Mosca'], ['Serpiente'],
        ['Lagartija'], ['Rana'], ['Tortuga', 1, N], ['Dinosaurio', 1, N],
        ['Pez', 2], ['Ballena'], ['Cangrejo'], ['Caballito de mar'], ['Estrella de mar'],
        ['Pulpo', 1, N], ['Tiburón', 1, N]
    ],
    'Personas': [
        // La mascota va primera y tambien encabeza "Todos"
        ['Mascota de la marca', 1, N, {destacado: true}],
        ['Niña', 4], ['Niño', 4], ['Chica adolescente', 4], ['Chico adolescente', 4], ['Bebé'],
        ['Mamá'], ['Papá'], ['Abuela'], ['Abuelo'], ['Granjera'], ['Granjero'],
        ['Niña con ropa de nieve'], ['Maestra', 1, N], ['Doctor', 1, N], ['Bombero', 1, N],
        ['Chef', 1, N], ['Ciclista', 2], ['Remero'], ['Buzo']
    ],
    'Fantasía': [
        ['Dragón'], ['Hada'], ['Mago'], ['Robot', 1, N], ['Unicornio', 1, N],
        ['Monstruo amigable', 1, N], ['Fantasma amigable', 1, N], ['Sirena', 1, N],
        ['Pirata', 1, N], ['Caballero', 1, N], ['Princesa', 1, N],
        ['Astronauta'], ['Cohete'], ['Extraterrestre', 1, N], ['Platillo volador', 1, N],
        ['Sol'], ['Luna llena'], ['Luna creciente'], ['Tierra'], ['Planeta'], ['Estrella', 3],
        ['Estrella fugaz']
    ],
    'Naturaleza': [
        ['Árbol', 4], ['Planta'], ['Pasto alto'], ['Cactus'], ['Narcisos'], ['Margarita', 3], ['Tulipán'],
        ['Ramo de flores'], ['Hongo'], ['Nube'], ['Nube de tormenta'], ['Tornado'], ['Arcoíris', 1, N],
        ['Roca', 1, N]
    ],
    'Cosas': [
        ['Manzana'], ['Durazno'], ['Banana', 1, N], ['Sandía', 1, N], ['Zanahoria', 1, N],
        ['Pizza', 1, N], ['Hamburguesa', 1, N], ['Helado', 1, N], ['Galleta', 1, N], ['Torta de cumpleaños'],
        ['Pelota'], ['Pelota de fútbol'], ['Pelota de básquet'], ['Arco de fútbol'], ['Aro de básquet', 1, N],
        ['Patineta', 1, N],
        ['Cama'], ['Mesa'], ['Silla', 1, N], ['Banquito'], ['Mesa de luz'], ['Lámpara', 1, N],
        ['Regalo', 1, N], ['Mochila', 1, N], ['Libro', 1, N], ['Cofre del tesoro', 1, N], ['Llave', 1, N],
        ['Globo', 1, N]
    ],
    'Lugares': [
        ['Casa', 4], ['Edificio de departamentos'], ['Escuela'], ['Tienda'], ['Hospital', 1, N],
        ['Granero'], ['Fuerte'], ['Castillo'], ['Iglú'], ['Cerca'], ['Buzón'],
        ['Auto con conductor', 2], ['Autobús'], ['Tren', 1, N], ['Camión de bomberos', 1, N],
        ['Avión con piloto'], ['Helicóptero', 1, N], ['Globo aerostático', 1, N], ['Velero'], ['Bote de remos']
    ]
};

const fondos = {
    'Afuera': [
        ['Ciudad'], ['Barrio'], ['Calle con semáforo', 1, N], ['Parque'], ['Plaza de juegos', 1, N],
        ['Granja'], ['Cancha de fútbol', 1, N], ['Cancha de básquet', 1, N]
    ],
    'Adentro': [
        ['Aula'], ['Biblioteca'], ['Dormitorio'], ['Cocina', 1, N], ['Living', 1, N],
        ['Habitación vacía'], ['Teatro'], ['Gimnasio', 2]
    ],
    'Naturaleza': [
        ['Primavera'], ['Verano'], ['Otoño'], ['Invierno'],
        ['Bosque'], ['Selva'], ['Sabana'], ['Desierto'], ['Ártico'], ['Montañas', 1, N],
        ['Río'], ['Lago'], ['Playa de día'], ['Playa al atardecer'], ['Playa de noche'], ['Fondo del mar']
    ],
    'Fantasía': [
        ['Castillo encantado', 1, N], ['Bosque mágico', 1, N], ['Cueva del dragón', 1, N],
        ['Barco pirata', 1, N], ['Espacio'], ['Superficie de la Luna'], ['Planeta extraño', 1, N],
        ['Nave por dentro', 1, N]
    ]
};

// El nombre de archivo no incluye la categoria: asi una imagen puede cambiar
// de categoria sin tener que renombrarla.
function build (tree, prefix) {
    const seen = new Set();
    return Object.entries(tree).map(([categoria, items]) => ({
        categoria,
        id: slug(categoria),
        elementos: items.map(([titulo, variantes = 1, origen, extra = {}]) => {
            const archivo = prefix + '-' + slug(titulo);
            if (seen.has(archivo)) {
                throw new Error('Nombre de archivo repetido: ' + archivo);
            }
            seen.add(archivo);
            return Object.assign(
                {titulo, archivo},
                variantes > 1 ? {variantes} : {},
                {origen: origen === N ? 'nuevo' : 'scratchjr'},
                extra
            );
        })
    }));
}

const data = {
    descripcion: 'Lista de personajes y fondos a dibujar. "origen: scratchjr" = idea tomada de la biblioteca ' +
        'original (solo el concepto, no el dibujo); "nuevo" = idea agregada. "variantes" = cuántas versiones ' +
        'distintas hacer (ej. 4 niñas diferentes): se entregan como archivo-1, archivo-2, etc. ' +
        'La biblioteca muestra además un botón "Todos" con la mascota primero.',
    personajes: build(personajes, 'p'),
    fondos: build(fondos, 'f')
};
fs.writeFileSync('inventario.json', JSON.stringify(data, null, 2) + '\n');

// Filas para la hoja de calculo (una fila por idea)
const rows = (groups) => [['Categoría', 'Título', 'Variantes', 'Origen', 'Archivo']].concat(
    ...groups.map((g) => g.elementos.map((e) => [g.categoria, e.titulo, e.variantes || 1,
        e.origen === 'nuevo' ? 'Nuevo' : 'ScratchJr', e.archivo]))
);
fs.writeFileSync('tablas.json', JSON.stringify({personajes: rows(data.personajes), fondos: rows(data.fondos)}));

const images = (g) => g.elementos.reduce((n, e) => n + (e.variantes || 1), 0);
for (const kind of ['personajes', 'fondos']) {
    const groups = data[kind];
    console.log(`${kind}: ${groups.reduce((n, g) => n + images(g), 0)} imagenes, ` +
        `${groups.reduce((n, g) => n + g.elementos.length, 0)} filas`);
    for (const g of groups) {
        console.log(`  ${g.categoria}: ${images(g)}`);
    }
}
