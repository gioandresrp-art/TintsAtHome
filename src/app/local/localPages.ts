export type LocalLocale = "en" | "es";

export const localPages = {
  "mobile-window-tinting-miami": {
    "city": "Miami",
    "image": "/services/tinting.webp",
    "en": {
      "title": "Mobile Window Tinting in Miami",
      "intro": "Get your car windows tinted at your home or another suitable location in Miami. Tell us where the vehicle is parked and which windows you want to tint, and we’ll confirm whether the location works for installation.",
      "heading": "Plan a visit around your day",
      "points": [
        [
          "Choose the windows",
          "Start with the glass you use most, or ask for advice on a consistent look around the vehicle."
        ],
        [
          "Discuss heat and privacy",
          "Tell us if glare, cabin comfort, UV exposure or privacy is your main concern. We’ll help narrow your film options."
        ],
        [
          "Confirm the workspace",
          "Let us know whether the vehicle is in a private driveway, a garage or a managed building. Check access rules before booking."
        ]
      ],
      "question": "What should I include in my quote request?",
      "answer": "Share your ZIP code, vehicle and the windows you want tinted. If you’re unsure about the film or shade, tell us what you want to improve."
    },
    "es": {
      "title": "Polarizado a domicilio en Miami",
      "intro": "Polariza los cristales de tu auto en casa o en otro lugar adecuado en Miami. Cuéntanos dónde estará estacionado el vehículo y qué cristales quieres polarizar para confirmar si podemos hacer la instalación allí.",
      "heading": "Organiza la instalación según tu día",
      "points": [
        [
          "Elige los cristales",
          "Empieza por los cristales que más te interesa cubrir o consulta cómo lograr un acabado uniforme."
        ],
        [
          "Cuéntanos qué te preocupa",
          "Si buscas menos calor, menos reflejos, protección UV o más privacidad, te ayudamos a elegir una película adecuada."
        ],
        [
          "Confirma el lugar de trabajo",
          "Indica si el vehículo estará en una entrada privada, un garaje o un edificio administrado. Consulta las reglas de acceso antes de reservar."
        ]
      ],
      "question": "¿Qué incluyo al solicitar la cotización?",
      "answer": "Comparte tu código postal, el vehículo y los cristales que quieres polarizar. Si aún dudas del tono o la película, cuéntanos qué quieres mejorar."
    }
  },
  "mobile-window-tinting-orlando": {
    "city": "Orlando",
    "image": "/services/tinting.webp",
    "en": {
      "title": "Mobile Window Tinting in Orlando",
      "intro": "Request mobile automotive window tinting for your Orlando address. We confirm coverage by ZIP code and check the installation space before arranging a visit.",
      "heading": "Check coverage before scheduling",
      "points": [
        [
          "Start with your ZIP code",
          "Provide the ZIP where the vehicle will be parked, even if you live somewhere else."
        ],
        [
          "Make parking access clear",
          "Tell us if the vehicle is behind a gate, in a shared garage or at a workplace so we can check the location with you."
        ],
        [
          "Select the windows in advance",
          "Use the 3D configurator to see how different shades look and decide whether you want selected windows or a more uniform finish."
        ]
      ],
      "question": "Do I need to drive to a shop in Orlando?",
      "answer": "This Orlando offering is mobile. We confirm coverage, a suitable workspace and scheduling with you before the visit."
    },
    "es": {
      "title": "Polarizado a domicilio en Orlando",
      "intro": "Solicita polarizado automotriz a domicilio en Orlando. Confirmamos la cobertura por código postal y revisamos el espacio de instalación antes de coordinar la visita.",
      "heading": "Confirma la cobertura antes de agendar",
      "points": [
        [
          "Empieza por el código postal",
          "Indica el código postal donde estará el vehículo, aunque vivas en otra zona."
        ],
        [
          "Aclara cómo acceder al estacionamiento",
          "Avísanos si el vehículo estará detrás de un portón, en un garaje compartido o en tu trabajo para revisar el lugar contigo."
        ],
        [
          "Elige los cristales por adelantado",
          "Usa el configurador 3D para comparar tonos y decidir si quieres polarizar cristales concretos o lograr un acabado más uniforme."
        ]
      ],
      "question": "¿Tengo que llevar el auto a un taller en Orlando?",
      "answer": "En Orlando esta oferta es a domicilio. Antes de la visita confirmamos contigo la cobertura, el espacio de trabajo y la disponibilidad."
    }
  },
  "window-tinting-doral": {
    "city": "Doral",
    "image": "/services/tinting.webp",
    "en": {
      "title": "Car Window Tinting in Doral",
      "intro": "Choose window tint around the way you use your car in Doral, from exposed daytime parking to regular commutes. See how different shades look before requesting an installation quote.",
      "heading": "Build a plan for your glass",
      "points": [
        [
          "Match your day-to-day use",
          "Mention where the vehicle spends most of the day and whether you want to reduce glare, improve comfort or add privacy."
        ],
        [
          "Compare shades in context",
          "Try the 3D preview, then ask which film and shade suit the glass you selected."
        ],
        [
          "Arrange installation",
          "Tell us whether you’d prefer to bring the vehicle in or request mobile installation in Doral. The team will confirm the appointment details."
        ]
      ],
      "question": "What if the vehicle already has film?",
      "answer": "Mention existing film, bubbles or peeling when you request a quote so the team can assess whether removal is needed."
    },
    "es": {
      "title": "Polarizado automotriz en Doral",
      "intro": "Elige el polarizado según cómo usas tu auto en Doral, desde las horas estacionado al sol hasta tus recorridos diarios. Compara el aspecto de varios tonos antes de solicitar la cotización.",
      "heading": "Elige qué hacer con cada cristal",
      "points": [
        [
          "Piensa en el uso diario",
          "Indica dónde pasa el vehículo la mayor parte del día y si quieres reducir reflejos, mejorar la comodidad o ganar privacidad."
        ],
        [
          "Compara los tonos",
          "Prueba la vista 3D y consulta qué película y tono se adaptan a los cristales seleccionados."
        ],
        [
          "Coordina la instalación",
          "Dinos si prefieres llevar el vehículo o solicitar una instalación a domicilio en Doral. El equipo confirmará los detalles de la cita."
        ]
      ],
      "question": "¿Qué pasa si el vehículo ya tiene polarizado?",
      "answer": "Menciona si la película existente tiene burbujas o se está despegando. Así el equipo puede evaluar si hace falta retirarla."
    }
  }
};

export type LocalSlug = keyof typeof localPages;
export const localSlugs = Object.keys(localPages) as LocalSlug[];
export const localPath = (locale: LocalLocale, slug: LocalSlug) => `/local/${locale}/${slug}`;
