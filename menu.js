// =====================================================================
// FoodLocal · PMV v0.2 · OFERTA DEL DÍA (un bloque por negocio)
// Este es el ÚNICO archivo que el equipo edita cada mañana.
// Se genera con la página publicar.html; ver README.md.
// precio: número sin $ · disponible: false = Agotado · abierto: false = hoy no abre
// demo: true = datos de demostración · whatsapp: solo con autorización del negocio
// =====================================================================
window.FOODLOCAL = {
  "version": "v0.2",
  "negocios": [
    {
      "codigo": "N01",
      "demo": true,
      "abierto": true,
      "nombre": "Cocina de Lupita (demostración)",
      "giro": "Comida casera tradicional",
      "direccion": "Calle Morelos #42, Col. Centro (dirección de demostración)",
      "horario": {
        "abre": "11:00",
        "cierra": "18:00",
        "dias": "Lunes a sábado"
      },
      "whatsapp": "",
      "fecha": "2026-12-01",
      "actualizado": "10:30",
      "platillos": [
        {
          "id": "mole-rojo",
          "nombre": "Mole rojo",
          "precio": 55,
          "descripcion": "Receta poblana con pollo deshebrado, arroz rojo esponjado y frijolitos negros refritos.",
          "disponible": true
        },
        {
          "id": "enchiladas-verdes",
          "nombre": "Enchiladas verdes",
          "precio": 45,
          "descripcion": "Tres piezas rellenas de pollo o queso, bañadas en salsa verde con crema, queso fresco y cebollita.",
          "disponible": true
        },
        {
          "id": "pozole",
          "nombre": "Pozole",
          "precio": 60,
          "descripcion": "Caldo tradicional sazonado con carne de cerdo y maíz cacahuazintle. Incluye orégano, rábano y tostadas.",
          "disponible": true
        },
        {
          "id": "agua-de-horchata",
          "nombre": "Agua de horchata",
          "precio": 15,
          "descripcion": "Agua fresca de arroz con canela natural y un toque ligero de vainilla (500 ml bien fría).",
          "disponible": true
        },
        {
          "id": "tamales-oaxaquenos",
          "nombre": "Tamales oaxaqueños",
          "precio": 35,
          "descripcion": "Tamales de mole negro con pollo, envueltos en hoja de plátano.",
          "disponible": false
        }
      ]
    },
    {
      "codigo": "N02",
      "demo": true,
      "abierto": true,
      "nombre": "Antojitos La Huasteca (demostración)",
      "giro": "Antojitos y bocoles",
      "direccion": "Av. Juárez #15, Col. Centro (dirección de demostración)",
      "horario": {
        "abre": "08:00",
        "cierra": "14:00",
        "dias": "Martes a domingo"
      },
      "whatsapp": "",
      "fecha": "2026-12-01",
      "actualizado": "08:15",
      "platillos": [
        {
          "id": "bocoles-de-frijol",
          "nombre": "Bocoles de frijol",
          "precio": 12,
          "descripcion": "Gordita de masa con manteca, rellena de frijol negro. Precio por pieza.",
          "disponible": true
        },
        {
          "id": "enchiladas-huastecas",
          "nombre": "Enchiladas huastecas",
          "precio": 50,
          "descripcion": "Orden de cinco con salsa de chile seco, cecina y queso fresco.",
          "disponible": true
        },
        {
          "id": "zacahuil-porcion",
          "nombre": "Zacahuil (porción)",
          "precio": 40,
          "descripcion": "Porción de tamal grande de cerdo horneado en hoja de plátano.",
          "disponible": true
        },
        {
          "id": "cafe-de-olla",
          "nombre": "Café de olla",
          "precio": 18,
          "descripcion": "Con canela y piloncillo, vaso de 350 ml.",
          "disponible": true
        }
      ]
    },
    {
      "codigo": "N03",
      "demo": true,
      "abierto": true,
      "nombre": "Taquería El Puente (demostración)",
      "giro": "Tacos y tortas",
      "direccion": "Calle Hidalgo #8, Col. Tahuizán (dirección de demostración)",
      "horario": {
        "abre": "17:00",
        "cierra": "23:00",
        "dias": "Diario"
      },
      "whatsapp": "",
      "fecha": "2026-12-01",
      "actualizado": "16:40",
      "platillos": [
        {
          "id": "tacos-de-pastor",
          "nombre": "Tacos de pastor",
          "precio": 15,
          "descripcion": "Con piña, cebolla y cilantro. Precio por pieza.",
          "disponible": true
        },
        {
          "id": "tacos-de-suadero",
          "nombre": "Tacos de suadero",
          "precio": 15,
          "descripcion": "Con cebolla y cilantro. Precio por pieza.",
          "disponible": true
        },
        {
          "id": "torta-de-milanesa",
          "nombre": "Torta de milanesa",
          "precio": 55,
          "descripcion": "Pan telera con milanesa de res, aguacate, jitomate y frijoles.",
          "disponible": true
        },
        {
          "id": "refresco-600-ml",
          "nombre": "Refresco 600 ml",
          "precio": 22,
          "descripcion": "Sabores varios.",
          "disponible": false
        }
      ]
    }
  ]
};
