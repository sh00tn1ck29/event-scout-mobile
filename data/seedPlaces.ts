import type { Event } from '../src/domain/entities/Event';

// Dane startowe katalogu miejsc. SqliteScoutRepository zapisuje je do bazy przy uruchomieniu.
// Stan odkrycia pochodzi z bazy (tabela discoveries), dlatego tutaj zawsze jest false.
export const seedPlaces: Event[] = [
  {
    "id": "zuraw",
    imageAsset: require('../assets/places/zuraw.jpg'),
    imageCredit: {
      author: 'DerHexer',
      sourceUrl: 'https://commons.wikimedia.org/wiki/File:%C5%BBuraw_in_Gda%C5%84sk.jpg',
      license: 'CC BY-SA 3.0',
      licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0/',
    },
    "title": "Żuraw nad Motławą",
    "category": "Historia",
    "location": "Długie Pobrzeże, Gdańsk",
    "latitude": 54.3506,
    "longitude": 18.6575,
    "xp": 100,
    "isDiscovered": false,
    "description": "Poznaj portową historię Gdańska.",
    "quest": "Przyjrzyj się drewnianej konstrukcji dawnego dźwigu."
  },
  {
    "id": "neptun",
    imageAsset: require('../assets/places/neptun.jpg'),
    imageCredit: {
      author: 'Wisniowy',
      sourceUrl: 'https://commons.wikimedia.org/wiki/File:Neptun_Gda%C5%84sk.JPG',
      license: 'Domena publiczna',
      licenseUrl: 'https://commons.wikimedia.org/wiki/File:Neptun_Gda%C5%84sk.JPG#Licensing',
    },
    "title": "Fontanna Neptuna",
    "category": "Zabytki",
    "location": "Długi Targ, Gdańsk",
    "latitude": 54.3486,
    "longitude": 18.6532,
    "xp": 75,
    "isDiscovered": false,
    "description": "Odkryj symbol miasta w sercu Głównego Miasta.",
    "quest": "Odszukaj trójząb Neptuna i detale balustrady."
  },
  {
    "id": "gora-gradowa",
    imageAsset: require('../assets/places/gora-gradowa.jpg'),
    imageCredit: {
      author: 'Artur Andrzej',
      sourceUrl: 'https://commons.wikimedia.org/wiki/File:Gora_Gradowa.JPG',
      license: 'Domena publiczna',
      licenseUrl: 'https://commons.wikimedia.org/wiki/File:Gora_Gradowa.JPG#Licensing',
    },
    "title": "Góra Gradowa",
    "category": "Punkty widokowe",
    "location": "Góra Gradowa, Gdańsk",
    "latitude": 54.3569,
    "longitude": 18.6378,
    "xp": 150,
    "isDiscovered": false,
    "description": "Spójrz na panoramę miasta i tereny stoczniowe.",
    "quest": "Odnajdź w panoramie wieże Głównego Miasta."
  },
  {
    "id": "park-oliwski",
    imageAsset: require('../assets/places/park-oliwski.jpg'),
    imageCredit: {
      author: 'Аимаина хикари',
      sourceUrl: 'https://commons.wikimedia.org/wiki/File:Park_Oliwski_10.jpg',
      license: 'CC0 1.0',
      licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
    },
    "title": "Park Oliwski",
    "category": "Natura",
    "location": "Oliwa, Gdańsk",
    "latitude": 54.4109,
    "longitude": 18.5612,
    "xp": 125,
    "isDiscovered": false,
    "description": "Poznaj zieloną stronę miasta podczas spaceru alejkami.",
    "quest": "Przyjrzyj się symetrii parkowego ogrodu."
  },
  {
    "id": "brama-wyzynna",
    imageAsset: require('../assets/places/brama-wyzynna.jpg'),
    imageCredit: {
      author: 'Andrzej Otrębski',
      sourceUrl: 'https://commons.wikimedia.org/wiki/File:Gdansk_Brama_Wyzynna.jpg',
      license: 'CC BY-SA 3.0',
      licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0/',
    },
    "title": "Brama Wyżynna",
    "category": "Zabytki",
    "location": "Wały Jagiellońskie, Gdańsk",
    "latitude": 54.3496,
    "longitude": 18.6458,
    "xp": 80,
    "isDiscovered": false,
    "description": "Rozpocznij eksplorację przy historycznej bramie miasta.",
    "quest": "Odszukaj herby na fasadzie bramy."
  }
];
