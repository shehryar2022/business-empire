// Append-only. Position determines the permanent asset ID and listing price.
const sectors = [
  ["Agriculture","AGR","Crates","Punjab Citrus Farm|Mango Grove|Potohar Olive Press|Sahiwal Dairy|Indus Seed Mill|Ravi Hydroponics|Highland Tea Estate"],
  ["Dining","DIN","Orders","Karachi Roll House|Peshawar Grill|Quetta Tea House|Lahori Tandoor|Makran Seafood|Pearl Patisserie|Summit Dining Club"],
  ["Retail","RTL","Sales","Anarkali Spices|Bamboo Stationery|Jinnah Optics|Orchid Cosmetics|Clockwork Watches|Silk Road Rugs|Regent Jewellers"],
  ["Travel","TRV","Bookings","Hunza Trek Guides|Swat Jeep Tours|Indus River Boats|Hopper Travel Desk|Lakeside Cabins|Passu Alpine Lodge|Baltoro Expeditions"],
  ["Health","HLT","Visits","Family Dispensary|Clarity Eye Centre|Pulse Physiotherapy|Wellness Nutrition|Spring Diagnostics|Nexus Imaging|Lifeline Hospital"],
  ["Education","EDU","Students","Alpha Tutoring|Stage Music School|Orbit Driving School|Atelier Design Lab|Byte Coding Academy|Crescent College|Pioneer Flight Academy"],
  ["Transport","MOV","Trips","City Cycle Hire|Shuttle Express|Beacon Car Rental|Pindi Bus Lines|Cold Chain Carriers|Khyber Rail Freight|Pacific Container Lines"],
  ["Manufacturing","MFG","Units","Kasur Leather Goods|Sialkot Sports Works|Multan Ceramics|Cobalt Furniture|Meridian Glass|Ironwood Machine Tools|Stratos Aero Parts"],
  ["Media","ART","Projects","Neon Photography|Stereo Podcasts|Kite Animation|Opal Recording Rooms|Aster Film Studio|Prime Sports Broadcast|Atlas Streaming"],
  ["Technology","TEC","Contracts","Signal Laptop Care|Grid Smart Homes|Lotus Web Studio|Canvas Game Works|Beacon Robotics|Maple Cloud Hosting|Axiom Microchips"],
  ["Energy","NRG","Megawatts","Daybreak Solar Installers|Spark Battery Shop|Transit EV Charging|Frontier Biogas|Riverbend Hydro|Dune Solar Park|Offshore Wind Array"],
  ["Construction","BLD","Projects","True Tile Works|Bahria Interiors|Copper Pipe Works|Metro Scaffold Hire|Archway Builders|Ridge Tunnelling|Delta Port Engineering"],
  ["Sports","SPT","Members","Spin Table Tennis|Street Cricket Nets|Arena Futsal|Green Padel Club|Harbour Sailing|Meadow Golf Resort|National Racing Circuit"],
  ["Services","SRV","Clients","Mint Tailors|Fresh Shoe Care|Garden Crew|Evergreen Events|Crown Wedding Hall|Vertex Facilities|Continental Exhibitions"],
  ["Water","AQU","Orders","Gulshan Water Refill|Rainbow Aquariums|Lake Trout Farm|Coastal Ice Plant|Bluefin Fisheries|Deep Sea Survey|Tidal Desalination"]
];
export const ventures=sectors.flatMap(([category,symbol,driver,names],s)=>
  names.split("|").map((name,i)=>({
    name,category,driver,symbol:symbol+(i+1),
    base:[18000,32500,63000,124000,280000,785000,1750000][i]+s*[750,1250,1800,4300,14000,33500,76000][i],
    tier:i<2?"Normal":i<5?"Premium":"Luxury",risk:2+i
  })));

const lines=[
 ["Cars","normal",4800,630,"City hatch","Daihatsu Move|Toyota Passo|Honda N One|Nissan Moco|Mitsubishi Mirage|Kia Morning|Mazda Carol|Suzuki Lapin|Honda Fit"],
 ["Cars","normal",11400,930,"Family sedan","Toyota Yaris ATIV|Nissan Sunny|Honda Grace|Mitsubishi Lancer|Toyota Premio|Nissan Bluebird|Mazda Axela|Hyundai Elantra|Honda Accord"],
 ["Cars","premium",51500,5700,"SUV","Kia Sorento|Honda CR-V|Mazda CX-5|Chery Tiggo 8|Haval H6|Hyundai Santa Fe|Toyota RAV4|Nissan X-Trail|Mitsubishi Pajero"],
 ["Cars","premium",123000,19200,"Executive sedan","Lexus IS 350|Audi A4|Volvo S60|Cadillac CT5|Genesis G70|Mercedes E 300|Audi S8|Maserati Quattroporte|Lexus LS 500"],
 ["Cars","luxury",430000,129000,"Performance coupe","Toyota GR Supra|Lotus Emira|Chevrolet Corvette C8|Audi R8|Aston Martin Vantage|McLaren 720S|Lamborghini Huracan|Ferrari 296 GTB|Bugatti Chiron"],
 ["Motorcycles","normal",1450,215,"Commuter","United US 70|Road Prince 70|Super Power 70|Unique UD 70|Honda Dream 70|Yamaha YB 125Z|Suzuki GSX 125"],
 ["Motorcycles","normal",3200,610,"Street bike","Honda CB125F|TVS Apache 160|Bajaj Pulsar 150|Yamaha FZ-S|Suzuki Gixxer 155|Hero Xtreme 160R|KTM 200 Duke"],
 ["Motorcycles","premium",19000,3900,"Roadster","Honda CB300R|Yamaha MT-07|Suzuki SV650|Kawasaki Z650|Triumph Street Triple|BMW F 900 R|Aprilia Tuono 660"],
 ["Motorcycles","premium",52000,8600,"Adventure","Royal Enfield Himalayan|Honda Transalp|Yamaha Tenere 700|KTM 890 Adventure|Ducati DesertX|Triumph Tiger 900|BMW F 850 GS"],
 ["Motorcycles","luxury",155000,44000,"Superbike","Honda CBR1000RR|Ducati SuperSport 950|Suzuki GSX-R1000|Aprilia RSV4|BMW M 1000 RR|Kawasaki Ninja H2|Ducati Superleggera V4"],
 ["Airplanes","normal",59500,8100,"Light aircraft","Cessna 150|Piper Cherokee|Diamond DA20|Tecnam P2002|Grumman Tiger"],
 ["Airplanes","premium",169000,52000,"Touring aircraft","Mooney M20|Piper Saratoga|Cessna Skylane|Beechcraft Baron|Piper Malibu"],
 ["Airplanes","premium",570000,105000,"Turboprop","Quest Kodiak|Piper Meridian|Pilatus PC-6|King Air 260|Daher TBM 940"],
 ["Airplanes","luxury",1320000,450000,"Business jet","Citation Mustang|Embraer Phenom 100|Nextant 400XTi|Learjet 45|Citation XLS"],
 ["Airplanes","luxury",4100000,1800000,"Long-range jet","Falcon 900LX|Gulfstream G500|Global 6500|Falcon 6X|Airbus ACJ319"]
];
export const fleet=lines.flatMap(([category,tier,base,step,desc,names])=>
 names.split("|").map((name,i)=>[name,base+step*i,desc,"Dealer stock",category==="Cars"?(tier==="normal"?(base<10000?"Budget Cars":"Standard Cars"):tier==="premium"?"Premium Cars":"Luxury Cars"):category,tier]));
const addresses=[
 ["Peshawar","Old Gate Haveli","Coppersmith Loft","Caravan Bazaar","Cypress Retreat","carved timber courts","craft studios","covered bazaar","terraced orchard"],
 ["Karachi","Saltwind Cottage","Keelhouse","Dockside Exchange","Tidewater House","sea breeze patio","harbour balconies","shipping offices","private pier"],
 ["Faisalabad","Cotton Row","Loomworks","Weavers Hall","Canal Gardens","brick courtyard","converted mill","textile showrooms","canal promenade"],
 ["Lahore","Kite Lane","Mural House","Liberty Walk","Shalimar Pavilion","roof terrace","artist lofts","cafe colonnade","fountain garden"],
 ["Islamabad","Pine Mews","Ridgeline","Civic Centre","Monal Heights","pine garden","mountain views","office atrium","infinity deck"],
 ["Quetta","Ochre Nook","Summit Flats","Stone Market","Juniper Lodge","sheltered veranda","hill balconies","stone galleries","winter conservatory"]
];
export const estates=addresses.flatMap(([city,...v],i)=>[
 [v[0],"Budget Houses",city,(1+i%3)+" bed",8900+i*940,32,9,v[4],"normal"],
 [v[1],"Apartments",city,(1+i%4)+" bed",29800+i*3700,48,14,v[5],"normal"],
 [v[2],"Commercial Properties",city,(6+i)+" units",148000+i*24500,71,18,v[6],"premium"],
 [v[3],"Luxury Houses",city,(5+i)+" bed",740000+i*198000,125,28,v[7],"luxury"]
]);

// Independent quoted issuers. Retain permanent symbols, bases and holdings.
const issuers=[
 "Goldleaf Harvest|Basin Irrigation|Tamarind Exports|North Grain|Alpine Fertilizer|Verdant Hydroponics|Sunfield Cotton",
 "Marble Foods|Blue Apron Mills|Sundown Kitchens|Pinto Coffee|Pistachio Brands|Lime Soda|Red Pepper Group",
 "Mosaic Stores|Willow Apparel|Fragrance House|Treasure Mart|Vivid Eyewear|Spindle Fabrics|Dawn Outfitters",
 "Silkway Resorts|Blue Lake Travel|Nomad Hotels|Horizon Cruises|Glacier Pass|Golden Ticket|Dune Caravan",
 "Healthspan Labs|Bloom Biotech|Curebridge|Tonic Pharma|Oxygen Devices|Halo Medical|Evercare Clinics",
 "Mindtree Books|Scholar Networks|Blackboard Press|Nova Campus|Lantern Learning|Quill Publishing|Elm Institute",
 "Trident Transit|Jetline Cargo|Southbound Rail|Wheelbase Leasing|Concord Express|Swift Ports|Sunrise Airways",
 "Redstone Steel|Carbon Foundry|Silver Wire|Bridgeworks|Granite Paper|Inkwell Plastics|Titan Castings",
 "Prism Studios|Silver Screen|Dastaan Radio|Canvas News|Starlight Music|Pixel Harbour|Beacon TV",
 "Zenith Systems|Cipher Hardware|Nimbus Data|Pulse Networks|Summit Silicon|Wavefront Logic|Vega Computing",
 "Meridian Electric|Ember Fuels|Green Grid|Pacific Cells|Helix Energy|Helio Power|Coastal Gas",
 "Archstone Cement|Deepwell Drilling|Cityline Roads|Northstar Housing|Quartz Concrete|Everest Cranes|Sapphire Quarries",
 "Champion Gear|Breakaway Clubs|Velocity Racing|Fieldhouse|Courtline|Stadium Works|Victory Sports",
 "Reliable Maintenance|Summit Security|Bright Staffing|Simple Dispatch|Amber Events|Atlas Consulting|Falcon Facilities",
 "Blue Reservoir|Clearwater Filters|Highland Springs|Harbour Utilities|Foam Marine|Cascade Pumps|Ocean Minerals"
].flatMap(s=>s.split("|"));
export const equities=ventures.map((v,i)=>[v.symbol,issuers[i]+" · "+v.category,24+(i*47)%327,"WC"]);
