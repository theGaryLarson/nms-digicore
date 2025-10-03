// noinspection SpellCheckingInspection

export type GalaxyEntry = {
    /** 1..256, human numbering */
    num: number;
    /** two-digit uppercase hex used in Universe Address GG field (00..FF) */
    hex: string;
    /** galaxy name */
    name: string;
};

/** Raw names in order (1..256) */
const GALAXY_NAMES: readonly string[] = [
    // 1–50
    "Euclid","Hilbert Dimension","Calypso","Hesperius Dimension","Hyades","Ickjamatew","Budullangr","Kikolgallr","Eltiensleen","Eissentam",
    "Elkupalos","Aptarkaba","Ontiniangp","Odiwagiri","Ogtialabi","Muhacksonto","Hitonskyer","Rerasmutul","Isdoraijung","Doctinawyra",
    "Loychazinq","Zukasizawa","Ekwathore","Yeberhahne","Twerbetek","Sivarates","Eajerandal","Aldukesci","Wotyarogii","Sudzerbal",
    "Maupenzhay","Sugueziume","Brogoweldian","Ehbogdenbu","Ijsenufryos","Nipikulha","Autsurabin","Lusontrygiamh","Rewmanawa","Ethiophodhe",
    "Urastrykle","Xobeurindj","Oniijialdu","Wucetosucc","Ebyeloof","Odyavanta","Milekistri","Waferganh","Agnusopwit","Teyaypilny",
    // 51–100
    "Zalienkosm","Ladgudiraf","Mushonponte","Amsentisz","Fladiselm","Laanawemb","Ilkerloor","Davanossi","Ploehrliou","Corpinyaya",
    "Leckandmeram","Quulngais","Nokokipsechl","Rinblodesa","Loydporpen","Ibtrevskip","Elkowaldb","Heholhofsko","Yebrilowisod","Husalvangewi",
    "Ovna'uesed","Bahibusey","Nuybeliaure","Doshawchuc","Ruckinarkh","Thorettac","Nuponoparau","Moglaschil","Uiweupose","Nasmilete",
    "Ekdaluskin","Hakapanasy","Dimonimba","Cajaccari","Olonerovo","Umlanswick","Henayliszm","Utzenmate","Umirpaiya","Paholiang",
    "Iaereznika","Yudukagath","Boealalosnj","Yaevarcko","Coellosipp","Wayndohalou","Smoduraykl","Apmaneessu","Hicanpaav","Akvasanta",
    // 101–150
    "Tuychelisaor","Rivskimbe","Daksanquix","Kissonlin","Aediabiel","Ulosaginyik","Roclaytonycar","Kichiaroa","Irceauffey","Nudquathsenfe",
    "Getaizakaal","Hansolmien","Bloytisagra","Ladsenlay","Luyugoslasr","Ubredhatk","Cidoniana","Jasinessa","Torweierf","Saffneckm",
    "Thnistner","Dotusingg","Luleukous","Jelmandan","Otimanaso","Enjaxusanto","Sezviktorew","Zikehpm","Bephembah","Broomerrai",
    "Meximicka","Venessika","Gaiteseling","Zosakasiro","Drajayanes","Ooibekuar","Urckiansi","Dozivadido","Emiekereks","Meykinunukur",
    "Kimycuristh","Roansfien","Isgarmeso","Daitibeli","Gucuttarik","Enlaythie","Drewweste","Akbulkabi","Homskiw","Zavainlani",
    // 151–200
    "Jewijkmas","Itlhotagra","Podalicess","Hiviusauer","Halsebenk","Puikitoac","Gaybakuaria","Grbodubhe","Rycempler","Indjalala",
    "Fontenikk","Pasycihelwhee","Ikbaksmit","Telicianses","Oyleyzhan","Uagerosat","Impoxectin","Twoodmand","Hilfsesorbs","Ezdaranit",
    "Wiensanshe","Ewheelonc","Litzmantufa","Emarmatosi","Mufimbomacvi","Wongquarum","Hapirajua","Igbinduina","Wepaitvas","Sthatigudi",
    "Yekathsebehn","Ebedeagurst","Nolisonia","Ulexovitab","Iodhinxois","Irroswitzs","Bifredait","Beiraghedwe","Yeonatlak","Cugnatachh",
    "Nozoryenki","Ebralduri","Evcickcandj","Ziybosswin","Heperclait","Sugiuniam","Aaseertush","Uglyestemaa","Horeroedsh","Drundemiso",
    // 201–256
    "Ityanianat","Purneyrine","Dokiessmat","Nupiacheh","Dihewsonj","Rudrailhik","Tweretnort","Snatreetze","Iwundaracos","Digarlewena",
    "Erquagsta","Logovoloin","Boyaghosganh","Kuolungau","Pehneldept","Yevettiiqidcon","Sahliacabru","Noggalterpor","Chmageaki","Veticueca",
    "Vittesbursul","Nootanore","Innebdjerah","Kisvarcini","Cuzcogipper","Pamanhermonsu","Brotoghek","Mibittara","Huruahili","Raldwicarn",
    "Ezdartlic","Badesclema","Isenkeyan","Iadoitesu","Yagrovoisi","Ewcomechio","Inunnunnoda","Dischiutun","Yuwarugha","Ialmendra",
    "Reponudrle","Rinjanagrbo","Zeziceloh","Oeileutasc","Zicniijinis","Dugnowarilda","Neuxoisan","Ilmenhorn","Rukwatsuku","Nepitzaspru",
    "Chcehoemig","Haffneyrin","Uliciawai","Tuhgrespod","Iousongola","Odyalutai",
] as const;

/** 1..256 → two-digit uppercase hex with Euclid=00 */
export const galaxyNumToHex = (num: number): string => {
    if (num < 1 || num > GALAXY_NAMES.length) throw new RangeError("Galaxy number out of range");
    return (num - 1).toString(16).toUpperCase().padStart(2, "0");
};

/** Hex (00..FF) → 1..256 */
export const galaxyHexToNum = (hex: string): number => {
    const n = parseInt(hex, 16);
    if (Number.isNaN(n) || n < 0 || n >= GALAXY_NAMES.length) throw new RangeError("Galaxy hex out of range");
    return n + 1;
};

/** Dropdown-friendly list: [{num, hex, name}] */
export const GALAXY_LIST: ReadonlyArray<GalaxyEntry> = GALAXY_NAMES.map((name, i) => ({
    num: i + 1,
    hex: i.toString(16).toUpperCase().padStart(2, "0"),
    name,
}));

/** Fast lookups */
export const GALAXY_HEX_TO_NAME: Readonly<Record<string, string>> =
    GALAXY_LIST.reduce<Record<string, string>>((acc, g) => {
        acc[g.hex] = g.name;
        return acc;
    }, {});

export const GALAXY_NUM_TO_NAME: Readonly<Record<number, string>> =
    GALAXY_LIST.reduce<Record<number, string>>((acc, g) => {
        acc[g.num] = g.name;
        return acc;
    }, {});

export const GALAXY_NAME_TO_HEX: Readonly<Record<string, string>> =
    GALAXY_LIST.reduce<Record<string, string>>((acc, g) => {
        acc[g.name] = g.hex;
        return acc;
    }, {});
