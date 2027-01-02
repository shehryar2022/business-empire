// Append-only. Position determines the permanent asset ID and listing price.
const sectors = [
  ["Agriculture","AGR","Crates","B0","Punjab Citrus Farm|Mango Grove|Potohar Olive Press|Sahiwal Dairy|Indus Seed Mill|Ravi Hydroponics|Highland Tea Estate"],
  ["Dining","DIN","Orders","B3","Karachi Roll House|Peshawar Grill|Quetta Tea House|Lahori Tandoor|Makran Seafood|Pearl Patisserie|Summit Dining Club"],
  ["Retail","RTL","Sales","B0","Anarkali Spices|Bamboo Stationery|Jinnah Optics|Orchid Cosmetics|Clockwork Watches|Silk Road Rugs|Regent Jewellers"],
  ["Travel","TRV","Bookings","B6","Hunza Trek Guides|Swat Jeep Tours|Indus River Boats|Hopper Travel Desk|Lakeside Cabins|Passu Alpine Lodge|Baltoro Expeditions"],
  ["Health","HLT","Visits","B4","Family Dispensary|Clarity Eye Centre|Pulse Physiotherapy|Wellness Nutrition|Spring Diagnostics|Nexus Imaging|Lifeline Hospital"],
  ["Education","EDU","Students","B7","Alpha Tutoring|Stage Music School|Orbit Driving School|Atelier Design Lab|Byte Coding Academy|Crescent College|Pioneer Flight Academy"],
  ["Transport","MOV","Trips","B6","City Cycle Hire|Shuttle Express|Beacon Car Rental|Pindi Bus Lines|Cold Chain Carriers|Khyber Rail Freight|Pacific Container Lines"],
  ["Manufacturing","MFG","Units","B24","Kasur Leather Goods|Sialkot Sports Works|Multan Ceramics|Cobalt Furniture|Meridian Glass|Ironwood Machine Tools|Stratos Aero Parts"],
  ["Media","ART","Projects","B7","Neon Photography|Stereo Podcasts|Kite Animation|Opal Recording Rooms|Aster Film Studio|Prime Sports Broadcast|Atlas Streaming"],
  ["Technology","TEC","Contracts","B7","Signal Laptop Care|Grid Smart Homes|Lotus Web Studio|Canvas Game Works|Beacon Robotics|Maple Cloud Hosting|Axiom Microchips"],
  ["Energy","NRG","Megawatts","B24","Daybreak Solar Installers|Spark Battery Shop|Transit EV Charging|Frontier Biogas|Riverbend Hydro|Dune Solar Park|Offshore Wind Array"],
  ["Construction","BLD","Projects","B24","True Tile Works|Bahria Interiors|Copper Pipe Works|Metro Scaffold Hire|Archway Builders|Ridge Tunnelling|Delta Port Engineering"],
  ["Sports","SPT","Members","B5","Spin Table Tennis|Street Cricket Nets|Arena Futsal|Green Padel Club|Harbour Sailing|Meadow Golf Resort|National Racing Circuit"],
  ["Services","SRV","Clients","B2","Mint Tailors|Fresh Shoe Care|Garden Crew|Evergreen Events|Crown Wedding Hall|Vertex Facilities|Continental Exhibitions"],
  ["Water","AQU","Orders","B6","Gulshan Water Refill|Rainbow Aquariums|Lake Trout Farm|Coastal Ice Plant|Bluefin Fisheries|Deep Sea Survey|Tidal Desalination"]
];
export const ventures=sectors.flatMap(([category,symbol,driver,image,names],s)=>
  names.split("|").map((name,i)=>({
    name,category,driver,image,symbol:symbol+(i+1),
    base:[18000,32500,63000,124000,280000,785000,1750000][i]+s*[750,1250,1800,4300,14000,33500,76000][i],
    tier:i<2?"Normal":i<5?"Premium":"Luxury",risk:2+i
  })));

const lines=[
 ["Cars","normal",4800,630,"V1","City hatch","Daihatsu Move|Toyota Passo|Honda N One|Nissan Moco|Mitsubishi Mirage|Kia Morning|Mazda Carol|Suzuki Lapin|Honda Fit"],
 ["Cars","normal",11400,930,"V7","Family sedan","Toyota Yaris ATIV|Nissan Sunny|Honda Grace|Mitsubishi Lancer|Toyota Premio|Nissan Bluebird|Mazda Axela|Hyundai Elantra|Honda Accord"],
 ["Cars","premium",51500,5700,"V31","SUV","Kia Sorento|Honda CR-V|Mazda CX-5|Chery Tiggo 8|Haval H6|Hyundai Santa Fe|Toyota RAV4|Nissan X-Trail|Mitsubishi Pajero"],
 ["Cars","premium",123000,19200,"V9","Executive sedan","Lexus IS 350|Audi A4|Volvo S60|Cadillac CT5|Genesis G70|Mercedes E 300|Audi S8|Maserati Quattroporte|Lexus LS 500"],
 ["Cars","luxury",430000,129000,"V35","Performance coupe","Toyota GR Supra|Lotus Emira|Chevrolet Corvette C8|Audi R8|Aston Martin Vantage|McLaren 720S|Lamborghini Huracan|Ferrari 296 GTB|Bugatti Chiron"],
 ["Motorcycles","normal",1450,215,"V11","Commuter","United US 70|Road Prince 70|Super Power 70|Unique UD 70|Honda Dream 70|Yamaha YB 125Z|Suzuki GSX 125"],
 ["Motorcycles","normal",3200,610,"V13","Street bike","Honda CB125F|TVS Apache 160|Bajaj Pulsar 150|Yamaha FZ-S|Suzuki Gixxer 155|Hero Xtreme 160R|KTM 200 Duke"],
 ["Motorcycles","premium",19000,3900,"V49","Roadster","Honda CB300R|Yamaha MT-07|Suzuki SV650|Kawasaki Z650|Triumph Street Triple|BMW F 900 R|Aprilia Tuono 660"],
 ["Motorcycles","premium",52000,8600,"V51","Adventure","Royal Enfield Himalayan|Honda Transalp|Yamaha Tenere 700|KTM 890 Adventure|Ducati DesertX|Triumph Tiger 900|BMW F 850 GS"],
 ["Motorcycles","luxury",155000,44000,"V37","Superbike","Honda CBR1000RR|Ducati SuperSport 950|Suzuki GSX-R1000|Aprilia RSV4|BMW M 1000 RR|Kawasaki Ninja H2|Ducati Superleggera V4"],
 ["Airplanes","normal",59500,8100,"V59","Light aircraft","Cessna 150|Piper Cherokee|Diamond DA20|Tecnam P2002|Grumman Tiger"],
 ["Airplanes","premium",169000,52000,"V61","Touring aircraft","Mooney M20|Piper Saratoga|Cessna Skylane|Beechcraft Baron|Piper Malibu"],
 ["Airplanes","premium",570000,105000,"V64","Turboprop","Quest Kodiak|Piper Meridian|Pilatus PC-6|King Air 260|Daher TBM 940"],
 ["Airplanes","luxury",1320000,450000,"V70","Business jet","Citation Mustang|Embraer Phenom 100|Nextant 400XTi|Learjet 45|Citation XLS"],
 ["Airplanes","luxury",4100000,1800000,"V75","Long-range jet","Falcon 900LX|Gulfstream G500|Global 6500|Falcon 6X|Airbus ACJ319"]
];
export const fleet=lines.flatMap(([category,tier,base,step,image,desc,names])=>
 names.split("|").map((name,i)=>[name,base+step*i,desc,"Dealer stock",category==="Cars"?(tier==="normal"?(base<10000?"Budget Cars":"Standard Cars"):tier==="premium"?"Premium Cars":"Luxury Cars"):category,tier,image]));
const districts=[["Peshawar","Khyber"],["Karachi","Coral"],["Faisalabad","Lyall"],["Lahore","Gulberg"],["Islamabad","Margalla"],["Quetta","Juniper"]];
export const estates=districts.flatMap(([city,district],i)=>[
 [district+" Courtyard","Budget Houses",city,"2 bed",8900+i*940,32,9,"Courtyard home","normal","P0"],
 [district+" Lofts","Apartments",city,"2 bed",29800+i*3700,48,14,"Corner apartment","normal","P17"],
 [district+" Arcade","Commercial Properties",city,(6+i)+" shops",148000+i*24500,71,18,"Retail frontage","premium","P24"],
 [district+" Manor","Luxury Houses",city,"6 bed",740000+i*198000,125,28,"Private pool","luxury","P8"]
]);
