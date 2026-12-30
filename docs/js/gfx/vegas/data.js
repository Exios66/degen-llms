/**
 * The real Las Vegas around the Strip, as numbers: what stands where, how high, and the mountains behind.
 * Made by scripts/build-vegas-skyline.py. Change the script, not this file.
 *
 * Building outlines, heights and roads: (c) OpenStreetMap contributors, Microsoft and the Overture Maps Foundation
 * (release 2026-12-16), Open Database License 1.0. This file is a derived database under the same licence:
 * https://opendatacommons.org/licenses/odbl/1-0/  https://openstreetmap.org/copyright  https://docs.overturemaps.org/attribution
 * Terrain: AWS Terrain Tiles; 3DEP and SRTM data courtesy of the U.S. Geological Survey.
 *
 * The map is flat and in metres: x runs east and y north of 36.0915 N, 115.1745 W, beside Mandalay Bay's gold tower.
 * Bearings are compass degrees: 0 north, 90 east. Heights stand on the building's own ground; ground is relative to
 * the street at Mandalay Bay, which is 655 m above the sea. The city is as it was in December 2026.
 */

/** key, name, x, y, ground, height, floors, skin, outline as x,y pairs from the centre, extras */
const ROWS = [
["mandalay_tower","Mandalay Bay",-28,34,0,146,43,"gold",[-5,104,-10,99,-11,20,-16,7,-23,-1,-91,-41,-93,-48,-88,-56,-80,-58,-14,-20,3,-17,13,-19,80,-58,87,-56,92,-47,91,-40,22,-1,15,6,10,19,9,99,4,104]],
["w_tower","W Las Vegas",-269,165,3,148,43,"gold",[-10,52,-28,50,-28,-27,52,-28,57,-21,53,-9,-6,-8]],
["mandalay_podium","Mandalay Bay casino and shops",-116,93,1,15,2,"sand",[-147,122,-146,75,-91,70,-91,36,-121,37,-121,-96,-151,-96,-151,-142,-71,-125,-56,-144,-35,-118,-20,-144,0,-144,101,-83,94,-106,130,-126,103,-172,84,-172,84,-256,164,-256,166,-196,131,-175,155,-133,192,-154,165,-126,186,-92,114,-29,110,62,97,62,117,89,101,101,86,81,30,81,27,115,11,115,9,248,-102,244,-102,126]],
["mandalay_porte_cochere","Mandalay Bay front entrance",34,73,-1,16,1,"sand",[-29,41,-29,-3,-17,-24,21,-46,39,-14,8,25,8,41]],
["mandalay_convention","Mandalay Bay Convention Center",-182,-406,6,26,3,"sand",[4,98,9,143,79,144,-236,144,-248,99,-227,100,-228,25,-172,-112,274,-102,265,49,31,50,31,98]],
["mandalay_west_wing","Shark Reef and meeting rooms",-301,-171,6,10,1,"sand",[-117,0,-117,-91,79,-91,79,122,-30,122,-29,-6]],
["mandalay_beach_stage","Mandalay Bay Beach stage",-164,-251,4,12,1,"sand",[-55,14,-58,51,-58,-11,64,-7,60,1,42,1,25,14,-42,0]],
["michelob_arena","Michelob Ultra Arena",-405,-94,7,30,5,"sand",[3,-56,42,-53,38,-41,63,-11,71,33,44,47,-57,47,-68,35,-60,25,-65,-11,-58,-28]],
["mandalay_garage","Mandalay Bay garage",-369,50,6,17,5,"concrete",[-111,-92,8,-92,31,-53,132,-53,132,76,-118,75]],
["four_seasons","Four Seasons Hotel lobby and pool house",-1,-83,1,11,2,"sand",[55,57,-13,95,-75,28,-42,-22,-35,-80,55,-83,57,-18,16,1,40,43,80,19]],
["moorea","Mandalay Bay Beach Club",-64,-178,2,8,2,"sand",[-2,27,-12,21,-14,0,-6,-18,0,-15,9,-30,18,-7,7,4,12,16]],
["luxor_pyramid","Luxor",-117,441,0,107,30,"black",[92,-91,91,91,-93,90,-92,-92],{shape:"pyramid"}],
["luxor_west_tower","Luxor west tower",-187,586,2,80,22,"bronze",[10,47,-11,47,-11,-48,10,-47]],
["luxor_east_tower","Luxor east tower",-49,587,0,80,22,"bronze",[10,47,-11,47,-11,-48,10,-48]],
["luxor_steps_1","Luxor west tower steps",-207,587,2,65,18,"bronze",[-10,-11,10,-11,10,11,-10,11]],
["luxor_steps_2","Luxor west tower steps",-230,587,2,40,11,"bronze",[-14,-11,15,-11,14,11,-14,10]],
["luxor_steps_3","Luxor west tower steps",-168,587,2,65,18,"bronze",[-9,-10,10,-10,10,11,-10,11]],
["luxor_steps_4","Luxor west tower steps",-145,587,1,40,11,"bronze",[-15,11,-14,-10,14,-11,14,11]],
["luxor_steps_5","Luxor east tower steps",-69,588,1,65,18,"bronze",[-10,-11,10,-11,10,11,-10,11]],
["luxor_steps_6","Luxor east tower steps",-92,588,1,40,11,"bronze",[-14,-11,15,-11,14,11,-14,10]],
["luxor_steps_7","Luxor east tower steps",-30,588,0,65,18,"bronze",[-9,-11,10,-11,10,11,-10,11]],
["luxor_steps_8","Luxor east tower steps",-7,588,0,40,11,"bronze",[-15,11,-14,-11,14,-11,14,11]],
["luxor_podium","Luxor north hall",-126,578,1,20,2,"sand",[-118,19,-128,-21,-72,-21,-51,-47,66,-46,87,-39,87,0,141,0,141,20,87,20,87,56,66,56,66,20,31,20,31,53,-17,53,-17,19,-51,19,-51,55,-72,55,-72,19]],
["luxor_obelisk","Luxor obelisk",106,442,-1,43,0,"sand",[-4,-6,5,-6,5,6,-4,6],{shape:"spire"}],
["luxor_sphinx","Luxor sphinx",15,440,-1,34,0,"sand",[-46,18,-46,-18,-33,-12,46,-10,44,-2,24,-2,24,4,44,4,43,15],{shape:"sphinx",face:90}],
["luxor_garage","Luxor garage",-422,422,5,14,4,"concrete",[-68,-89,2,-91,1,-17,16,-17,16,-91,93,-91,92,41,16,40,16,112,-75,112]],
["excalibur_north_tower","Excalibur north tower",-146,881,1,81,28,"white",[71,17,69,25,73,25,70,40,-21,41,-21,30,-27,24,-37,24,-36,-67,-29,-67,-29,-82,-14,-81,-15,8,-23,8,-23,21,-18,27,-6,27,-6,18]],
["excalibur_south_tower","Excalibur south tower",-26,762,1,81,28,"white",[39,71,24,74,24,71,18,71,18,-5,27,-5,27,-17,21,-23,9,-23,9,-14,-74,-13,-74,-26,-68,-26,-66,-37,22,-36,22,-26,30,-19,40,-19]],
["excalibur_podium","Excalibur casino",-86,821,1,14,2,"white",[-127,-99,-93,-63,-64,-92,-101,-127,-63,-117,-39,-69,-16,-66,-6,-96,89,-94,99,12,68,15,115,93,84,119,13,66,10,100,-88,100,-89,-50,-120,-65]],
["excalibur_keep_ne","Excalibur castle, north-east keep",-44,850,1,29,9,"white",[-7,32,-31,9,8,-32,30,-12,17,1,23,7]],
["excalibur_keep_sw","Excalibur castle, south-west keep",-129,796,1,29,9,"white",[-31,13,-17,-1,-22,-7,7,-32,31,-9,-7,32]],
["excalibur_turret_1","Excalibur turret",-56,857,1,60,16,"white",[0,6,-6,1,-1,-6,6,0],{shape:"turret",roof:"blue"}],
["excalibur_turret_2","Excalibur turret",-31,857,1,54,14,"white",[1,5,-5,0,-1,-5,5,-1],{shape:"turret",roof:"red"}],
["excalibur_turret_3","Excalibur turret",-72,859,1,54,14,"white",[0,6,-6,-1,0,-7,6,-1],{shape:"turret",roof:"gold"}],
["excalibur_turret_4","Excalibur turret",-40,896,1,51,13,"white",[2,7,-7,4,-3,-7,7,-2],{shape:"turret",roof:"blue"}],
["excalibur_turret_5","Excalibur turret",-14,870,1,51,13,"white",[2,7,-7,1,-2,-7,8,-3],{shape:"turret",roof:"red"}],
["excalibur_turret_6","Excalibur turret",-72,886,1,54,14,"white",[2,6,-6,1,-2,-6,6,-2],{shape:"turret",roof:"blue"}],
["excalibur_turret_7","Excalibur turret",-140,789,1,54,14,"white",[-1,5,-5,-1,1,-5,5,1],{shape:"turret",roof:"blue"}],
["excalibur_turret_8","Excalibur turret",-100,787,1,54,14,"white",[0,6,-6,0,0,-6,6,-1],{shape:"turret",roof:"gold"}],
["excalibur_turret_9","Excalibur turret",-101,759,1,54,14,"white",[1,6,-6,1,-2,-6,6,-2],{shape:"turret",roof:"red"}],
["excalibur_turret_10","Excalibur turret",-150,808,1,48,12,"white",[1,6,-6,1,-2,-5,6,-1],{shape:"turret",roof:"blue"}],
["excalibur_turret_11","Excalibur turret",-29,881,1,48,12,"white",[0,9,-9,0,0,-9,10,0],{shape:"turret",roof:"gold"}],
["excalibur_turret_12","Excalibur turret",-140,767,2,48,12,"white",[9,0,0,10,-10,0,0,-9],{shape:"turret",roof:"red"}],
["excalibur_garage","Excalibur garage",-351,762,2,14,4,"concrete",[49,66,-50,76,-49,-75,49,-75]],
["allegiant","Allegiant Stadium",-794,-85,10,69,0,"black",[18,143,-31,132,-79,100,-106,66,-125,12,-126,-41,-116,-79,-91,-113,-43,-140,2,-141,66,-111,105,-66,124,-14,125,40,108,91,68,130],{shape:"stadium"}],
["ballpark","Athletics ballpark, under construction",408,862,-4,84,0,"steel",[-95,-55,-70,-81,-28,-103,10,-111,75,-84,110,-19,99,42,78,82,21,112,-30,107,-73,82,-103,38,-114,-9],{shape:"ballpark",bowl:30,arches:3,span:213,face:315}],
["oyo_tower","OYO",598,864,-9,60.8,19,"white",[10,-31,10,35,6,35,6,28,-10,29,-10,-28,-8,-31]],
["oyo_wing","OYO north wing",628,904,-10,32,10,"white",[36,-9,36,9,-35,9,-35,-11,-24,-12,-24,-5,-20,-5,-20,-9]],
["nyny_1","New York-New York",-68,1131,0,87,28,"brick",[-2,14,-13,3,-8,-1,-11,-4,0,-14,14,0]],
["nyny_empire","New York-New York, the Empire State",-63,1155,-1,140,44,"stone",[-17,0,-1,-17,17,1,1,18],{shape:"deco",mast:161}],
["nyny_2","New York-New York",-52,1177,-1,108,35,"sand",[0,15,-15,0,1,-16,16,-1]],
["nyny_3","New York-New York, the Century",-35,1189,-1,124,40,"brick",[-2,14,-15,1,1,-15,14,-1,7,6,10,9,7,12,4,9]],
["nyny_4","New York-New York",-31,1210,-1,108,35,"stone",[-16,-2,-8,-10,-6,-8,0,-13,3,-10,6,-13,12,-7,8,-2,13,3,13,12,-6,12]],
["nyny_5","New York-New York",-22,1230,-1,124,40,"bronze",[-14,8,-14,-8,14,-8,14,8]],
["nyny_6","New York-New York",-7,1248,-1,99,32,"sand",[-10,-10,12,-10,12,5,5,5,5,12,-10,12]],
["nyny_8","New York-New York",-15,1212,-1,71,23,"stone",[7,10,-4,10,-4,1,-9,-4,-2,-11,7,-2]],
["nyny_chrysler","New York-New York, the Chrysler",-3,1268,-1,118,38,"stone",[-10,8,-10,-8,11,-8,11,8],{shape:"deco",mast:149}],
["nyny_7","New York-New York",4,1285,-2,87,28,"brick",[11,-9,11,7,7,10,-11,7,-11,-9]],
["nyny_podium","New York-New York casino",5,1190,-1,20,2,"brick",[-79,-20,-117,-63,-37,-66,-33,-109,-11,-109,-6,-66,17,-66,32,-121,91,-81,74,-6,79,102,-26,102,-99,31]],
["nyny_garage","New York-New York garage",-188,1167,-1,25,8,"concrete",[35,95,-39,94,-37,-96,39,-95]],
["tmobile_arena","T-Mobile Arena",-332,1258,-1,38,0,"bronze",[-18,83,-12,69,-39,53,-47,64,-70,41,-91,2,-94,-20,-81,-62,-65,-78,-33,-90,2,-87,53,-58,46,-48,67,-26,80,-32,95,9,83,57,55,83,19,92]],
["mgm_grand","MGM Grand",478,1212,-7,89,30,"green",[-4,113,-8,121,-21,121,-25,117,-25,16,-31,10,-69,9,-73,5,-74,-8,-69,-13,-31,-12,-25,-19,-24,-115,-20,-120,-7,-120,-3,-116,-3,-19,4,-12,102,-10,106,-5,106,7,101,13,4,10,-3,17]],
["mgm_grand_steps","MGM Grand west wing, the stairs",372,1210,-4,72,23,"green",[-14,12,-27,8,-28,-7,-23,-11,30,-11,25,-5,25,7,30,12]],
["mgm_grand_west","MGM Grand west wing",287,1210,-3,55,18,"green",[-59,9,-59,-8,61,-9,58,-6,60,9]],
["mgm_podium","MGM Grand casino",413,1219,-5,20,2,"green",[-233,-74,-199,-147,27,-136,27,-106,58,-127,62,-76,171,-12,162,79,203,90,204,145,243,191,101,166,101,106,25,110,24,147,-62,120,-70,0,-185,0]],
["mgm_arena","MGM Grand Garden Arena",533,1475,-8,26,6,"green",[49,62,-48,62,-48,-63,49,-63]],
["signature_1","The Signature at MGM Grand 1",697,1616,-12,145,38,"blue",[-30,-11,-12,-28,-10,-26,-7,-28,28,6,25,9,29,12,11,30]],
["signature_2","The Signature at MGM Grand 2",711,1699,-13,145,38,"blue",[-29,-12,-11,-30,30,12,12,30]],
["signature_3","The Signature at MGM Grand 3",714,1775,-14,145,38,"blue",[-30,-12,-12,-30,30,12,12,30]],
["showcase","Showcase Mall",195,1286,-2,24,5,"white",[-20,-79,18,-79,18,82,-16,82]],
["park_mgm","Park MGM",-142,1466,-2,110,32,"sand",[-17,10,-97,9,-97,-4,-92,-4,-92,-11,-19,-11,0,-21,37,-84,57,-78,18,-11,18,10,58,77,45,84,42,79,36,83,0,19]],
["park_mgm_podium","Park MGM casino",-52,1457,-2,18,3,"sand",[-185,5,-152,-6,-153,-33,-130,-32,-130,-2,-90,-12,-51,-93,16,-119,143,-37,155,64,-44,63,-37,119,-81,143,-121,74,-95,35,-158,44,-185,29]],
["aria_main","Aria",-245,1741,-3,183,60,"silver",[19,62,14,76,12,70,0,71,-13,36,-16,9,-13,-30,7,-81,16,-71,12,-64,18,-56,8,-24,5,-1,7,30]],
["aria_north","Aria north crescent",-189,1867,-3,163,55,"silver",[16,61,5,56,6,49,-4,43,-8,-1,-28,-44,-23,-55,-18,-47,-4,-49,8,-21,15,7]],
["aria_wing_1","Aria west wing",-305,1762,-3,65,25,"silver",[44,-2,51,28,14,14,-40,8,-44,-1,-50,0,-58,-13,-31,-17,1,-15]],
["aria_wing_2","Aria middle wing",-219,1820,-3,65,25,"silver",[23,50,-5,24,-26,-8,-14,-9,-12,-3,-7,-17,-19,-49,2,-32,26,-2,12,0,7,-8,2,3]],
["aria_wing_3","Aria east wing",-142,1880,-3,100,35,"silver",[-36,-26,-7,-12,27,-5,42,17,7,14,-30,3]],
["aria_podium","Aria casino",-298,1700,-3,20,3,"silver",[-171,88,-170,-188,5,-187,5,-132,76,-127,77,-49,154,-49,192,-2,152,12,134,54,152,93,194,106,205,216,168,231,111,222,86,159,-1,89]],
["vdara_1","Vdara",-317,2000,-3,174,57,"silver",[-55,0,-51,-10,-29,-3,-4,-2,24,-7,44,-17,52,-6,32,4,4,10,-26,9]],
["vdara_2","Vdara",-335,2013,-4,165,55,"silver",[-41,-14,2,-3,43,-7,46,4,15,8,-18,6,-45,-4]],
["vdara_3","Vdara",-300,1987,-3,140,48,"silver",[-35,11,-35,2,-3,-2,28,-17,34,-9,7,6]],
["waldorf","Waldorf Astoria",17,1628,-3,164,47,"silver",[41,-10,32,-4,32,1,-1,9,-12,34,-38,44,-24,6,-31,6,-24,-15,3,-24,5,-18,44,-32]],
["veer_west","Veer west tower",-45,1765,-3,132,37,"yellow",[15,14,-15,26,-15,-15,15,-26],{lean:-5}],
["veer_east","Veer east tower",12,1765,-3,132,37,"yellow",[13,15,-13,25,-15,-13,15,-25],{lean:5}],
["crystals","The Shops at Crystals",16,1811,-3,30,3,"silver",[-111,-15,-89,-31,-89,-7,-17,-33,-19,-59,21,-64,79,-103,81,58,-4,71,0,55,-78,46,-107,86]],
["martin","The Martin",-700,1882,-2,157,45,"blue",[-27,-1,-32,-3,-30,-15,24,-13,25,-3,21,0,34,0,35,10,-26,15,-30,4]],
["panorama_1","Panorama Tower 1",-721,1787,-2,122,33,"white",[11,36,-9,36,-14,24,-16,6,-11,-35,9,-35,12,-28,15,-3]],
["panorama_2","Panorama Tower 2",-723,1695,-1,122,33,"white",[10,-36,16,5,14,26,11,35,-9,35,-14,-25,-10,-35]],
["cosmo_chelsea","The Cosmopolitan, Chelsea tower",-146,2034,-4,184,53,"blue",[-84,24,-83,0,-42,0,17,-24,79,-25,79,4,23,4,-31,25]],
["cosmo_boulevard","The Cosmopolitan, Boulevard tower",37,2073,-4,184,51,"blue",[-27,23,-28,-23,24,-24,29,17,25,22]],
["cosmo_podium","The Cosmopolitan podium",-14,2016,-4,45,11,"blue",[-53,29,-54,-25,53,-28,47,30]],
["elara","Elara",539,1934,-11,183,52,"blue",[-75,-10,68,-10,68,11,-58,11,-62,6,-70,7,-70,3,-65,3]],
["planet_hollywood","Planet Hollywood",290,2061,-7,122,39,"sand",[-35,1,12,-97,25,-96,31,-87,3,-18,-1,-20,-8,-4,-8,4,-1,20,2,19,31,88,23,97,11,98]],
["planet_hollywood_s","Planet Hollywood south wing",257,2009,-7,80,25,"sand",[24,-1,14,18,-21,1,-21,-7,-12,-18]],
["planet_hollywood_n","Planet Hollywood north wing",257,2114,-7,80,25,"sand",[14,-18,24,1,-12,18,-18,13,-22,-2]],
["miracle_mile","Miracle Mile Shops",345,2044,-8,20,3,"sand",[-167,47,-157,-98,1,-97,1,-143,-87,-143,-103,-182,52,-181,51,-141,190,-97,189,109,50,141,-161,139,-144,113]],
["grand_chateau","Marriott's Grand Chateau",470,1763,-9,128,38,"sand",[-20,49,-34,50,-42,38,-12,6,-42,-25,-42,-29,-34,-37,-20,-37,6,-10,33,-37,46,-36,54,-28,55,-23]],
["polo_towers","Polo Towers",328,1667,-5,58,18,"white",[-23,32,-42,32,-43,-31,-24,-31,-24,-11,24,-13,23,-32,43,-33,44,31,25,31,24,12,-23,13]],
["eiffel","Eiffel Tower",204,2326,-6,165,0,"iron",[0,32,-23,23,-32,0,-23,-23,0,-32,23,-23,32,0,23,23],{shape:"eiffel"}],
["paris","Paris Las Vegas",363,2325,-9,112,35,"cream",[-50,62,-63,49,-20,5,-19,-4,-62,-47,-48,-61,-6,-18,4,-18,47,-62,62,-48,19,-4,19,5,62,49,47,63,3,19,-7,18]],
["paris_podium","Paris casino",361,2308,-9,18,3,"cream",[-74,-37,-56,-101,147,-97,148,80,-182,79,-181,36,-167,36,-175,-54]],
["paris_balloon","Paris balloon sign",177,2208,-6,46,0,"blue",[8,7,-1,11,-7,9,-11,0,-9,-7,1,-11,7,-8,11,-2],{shape:"balloon"}],
["versailles","Paris, the Versailles tower",285,2433,-8,80,25,"cream",[-60,11,-65,-1,-60,-4,-60,-10,25,-12,57,-10,57,-4,62,-1,57,11]],
["horseshoe","Horseshoe",498,2503,-15,80,25,"sand",[-104,32,-104,23,-109,18,-104,15,-105,7,-11,4,-14,-80,-6,-80,-4,-86,2,-81,12,-81,14,2,101,0,102,9,107,11,102,18,102,26]],
["horseshoe_podium","Horseshoe casino",497,2469,-14,20,5,"sand",[-155,-53,136,-55,136,-127,141,-88,188,-74,145,-47,139,45,103,60,-143,67]],
["bellagio","Bellagio",-189,2398,-4,135,36,"cream",[26,10,34,58,55,107,32,117,9,68,-2,14,-105,13,-105,-14,-2,-13,10,-68,31,-118,56,-107,34,-59,24,-10,31,-5,32,2]],
["bellagio_cupola","Bellagio cupola",-167,2398,-4,155,37,"cream",[-2,10,-10,0,-5,-9,2,-10,8,-6,10,2,7,8],{base:135,shape:"cupola"}],
["bellagio_spa","Bellagio Spa tower",-257,2158,-4,112,33,"cream",[13,60,-13,60,-14,-60,12,-61]],
["bellagio_podium","Bellagio casino",-244,2335,-4,15,3,"cream",[-233,-122,-196,-123,-196,-220,-154,-220,-131,-268,-85,-236,-10,-244,-26,-117,155,-105,153,-29,216,2,175,70,348,202,217,207,184,160,102,200,42,163,42,107,-41,107,-50,63,-103,62,-103,144,-159,144,-205,89]],
["caesars_augustus","Caesars Palace, Augustus tower",-78,2636,-3,111,26,"cream",[-55,15,-71,16,-72,-11,-57,-11,-57,-15,-18,-16,-18,-21,28,-22,28,-17,60,-18,61,-15,69,-15,70,12,61,12,61,15,-16,22,-16,17,-55,18]],
["caesars_octavius","Caesars Palace, Octavius tower",-223,2647,-4,107,23,"cream",[-18,16,-57,18,-58,-14,-19,-15,-19,-18,57,-17,58,14,-18,19]],
["caesars_palace","Caesars Palace, Palace tower",-219,2802,-4,133,30,"cream",[82,12,-81,18,-82,-11,81,-18]],
["caesars_forum_tower","Caesars Palace, Forum tower",-92,2861,-4,71,22,"cream",[0,7,-15,35,-36,25,-25,2,-31,-8,-25,-12,-23,-10,2,-25,4,-21,39,-22,40,2,8,3,7,6]],
["caesars_julius","Caesars Palace, Julius tower",-101,2739,-3,52,16,"cream",[2,37,-18,27,-8,7,-8,-8,-20,-26,-4,-36,7,-27,13,-16,17,-16,18,14,14,14]],
["caesars_julius_2","Caesars Palace, Julius tower extension",-113,2807,-4,45,14,"cream",[-17,-20,-6,-41,14,-31,8,-19,6,-3,23,29,3,41,-16,8]],
["nobu","Caesars Palace, Nobu",-62,2797,-4,40,12,"cream",[31,13,-31,14,-31,-13,31,-15]],
["caesars_podium","Caesars Palace casino",-159,2781,-4,18,2,"cream",[-281,69,-273,-110,-182,-112,-180,6,-32,0,-1,-5,-26,-25,-3,-120,-121,-116,-122,-148,162,-172,175,-84,141,-82,177,-62,158,-18,217,75,206,110,148,111,140,181,6,170,3,77,-128,81,-129,42]],
["forum_shops","The Forum Shops",-127,3062,-5,20,3,"cream",[-128,41,-127,69,-254,59,-257,-51,-79,-39,3,-112,55,-97,57,-44,84,-27,253,-44,274,44,258,68,108,75,94,54]],
["flamingo_1","Flamingo",268,2708,-7,83,28,"pink",[108,-32,109,-12,-33,-13,-34,76,-35,80,-56,80,-56,-26,-36,-25,-36,-33]],
["flamingo_2","Flamingo north tower",265,2837,-7,83,28,"pink",[-26,-56,-7,-59,-8,11,52,12,52,33,-9,33,-9,25,-28,22]],
["flamingo_hgv","Hilton Grand Vacations at the Flamingo",497,2793,-14,51.2,16,"white",[5,63,-6,63,-6,-63,5,-63,5,-16,9,-15,9,-7,3,-7,3,6,9,6,9,15,5,16]],
["high_roller","High Roller",573,2874,-15,167.6,0,"white",[4,79,-4,79,-4,-79,4,-79],{shape:"wheel",r:79.2,face:90}],
["linq","The LINQ",346,2986,-9,64,20,"white",[-81,-18,-55,-9,-54,25,-21,24,-20,-60,-2,-60,1,-23,71,-25,72,-62,88,-63,91,-5,1,-3,2,25,33,25,33,43,-79,49]],
["harrahs_1","Harrah's",390,3104,-12,109,35,"cream",[42,44,36,46,17,46,-21,10,-35,11,-35,-20,-24,-20,5,-53,10,-55,24,-42,-8,-9,-8,-4,22,25,42,25]],
["harrahs_2","Harrah's south tower",298,3129,-9,72,23,"cream",[-9,31,-10,-23,-6,-23,-6,-34,9,-35,10,31]],
["venetian","The Venetian",495,3331,-15,145,37,"cream",[-11,16,-106,18,-107,-14,-10,-16,-1,-20,52,-74,74,-52,29,-5,29,6,77,51,55,73,-1,20]],
["venezia","The Venetian, Venezia tower",450,3214,-14,99,24,"cream",[49,54,37,54,37,5,-38,6,-37,55,-41,55,-41,60,-61,60,-62,55,-66,55,-68,-37,67,-38,68,54,50,57]],
["palazzo","The Palazzo",605,3601,-16,196,53,"cream",[26,17,28,83,16,83,6,89,6,83,-4,83,-6,25,-8,26,-24,-9,-73,-41,-66,-51,-69,-54,-66,-60,-62,-57,-55,-67,0,-29,4,-23,9,-22,49,-44,63,-17,24,5,26,8,22,10]],
["campanile","The Campanile",284,3330,-11,96,0,"brick",[-9,7,-6,-10,10,-7,7,9],{shape:"campanile"}],
["venetian_podium","The Venetian casino",470,3358,-15,24,3,"cream",[-128,135,-99,81,-112,-11,-84,-11,-88,-181,94,-183,106,161,-103,168]],
["venetian_expo","Venetian Expo",730,3348,-17,26,3,"sand",[185,-152,185,42,52,86,-18,198,-153,201,-137,-136]],
["sphere","Sphere",1118,3300,-20,112,0,"led",[0,78,-30,73,-56,56,-73,30,-78,0,-73,-30,-56,-56,-30,-73,0,-78,30,-73,56,-56,73,-30,78,0,73,30,56,56,30,73],{shape:"sphere",r:78.5}],
["guitar","Hard Rock guitar tower",136,3289,-7,201,42,"blue",[48,11,-48,12,-49,-11,48,-12],{shape:"guitar",face:0}],
["hard_rock_tower","Hard Rock, the former Mirage tower",-61,3301,-6,102,30,"white",[-112,13,-118,5,-112,-9,-11,-17,57,-86,71,-81,72,-71,8,-4,76,66,71,80,44,72,-9,15]],
["hard_rock_podium","Hard Rock, under reconstruction",-107,3348,-6,15,1,"concrete",[-101,10,-102,-46,-251,-39,-253,-100,-36,-85,8,-195,151,-169,163,-202,221,-158,192,-71,212,41,121,71,127,217,79,217,67,108,14,155,-133,158,-134,94,-50,69,-141,71,-178,95,-138,94,-165,146,-225,156,-291,29]],
["treasure_island","Treasure Island",234,3683,-12,112,36,"coral",[-87,13,-87,5,-92,5,-92,0,-87,0,-87,-8,-11,-10,41,-65,48,-60,51,-64,55,-61,51,-56,57,-51,19,-9,18,9,59,48,54,54,58,58,54,62,50,57,45,63,-10,11]],
["fashion_show","Fashion Show",257,3976,-16,22,3,"silver",[-189,-26,-196,-80,-135,-89,-131,-59,-115,-108,99,-107,99,-162,171,-170,263,-30,248,2,305,37,164,57,164,118,100,119,99,55,56,55,45,124,-54,125,-54,68,-80,68,-79,133,-127,148,-166,133,-166,94,-280,107,-297,-11]],
["trump","Trump International",166,4226,-16,195,64,"gold",[41,14,20,17,-39,14,-41,5,-40,-15,-20,-18,40,-16]],
["trump_podium","Trump International base",169,4223,-16,24,6,"gold",[40,-42,41,45,-16,46,-28,28,-39,28,-46,-41]],
["wynn","Wynn",808,3902,-19,187,45,"bronze",[-10,-109,0,-116,11,-115,22,-75,23,-21,18,15,6,57,-26,112,-42,105,-40,102,-45,99,-13,40,-2,-1,1,-45]],
["encore","Encore",876,4206,-22,192,52,"bronze",[-65,55,-72,51,-42,12,6,-29,68,-55,70,-48,74,-49,78,-42,76,-29,49,-20,5,7,-30,41,-49,66,-55,60,-59,64,-67,58]],
["encore_podium","Encore casino",901,4113,-22,18,2,"bronze",[-67,-25,-75,-81,4,-104,-14,-166,58,-226,104,-29,154,-80,191,43,24,73,-79,168,-161,118,-189,64]],
["palms_place","Palms Place",-2185,2513,15,157,48,"blue",[29,-37,26,41,-2,41,-16,33,-29,32,-31,-35]],
["palms_fantasy","Palms, Fantasy tower",-1806,2495,9,140,40,"white",[-35,5,-35,-19,-7,-10,34,-10,34,11,26,13,8,14]],
["palms","Palms",-1765,2593,9,126,42,"white",[-23,-10,21,-10,27,3,22,10,-23,11,-23,3,-28,0,-23,-2]],
["palms_podium","Palms casino",-1907,2527,10,15,2,"white",[-311,-22,-282,-62,260,-50,271,7,173,91,96,58,55,80,40,49,-42,67,-47,26,-280,27]],
["rio_masquerade","Rio, Masquerade tower",-1084,2747,-1,124,41,"violet",[-32,9,-53,19,-60,15,-62,9,-59,2,-40,-8,-3,-18,43,-7,57,2,61,11,53,19,9,4]],
["rio_ipanema","Rio, Ipanema tower",-1225,2902,1,74,20,"violet",[1,-4,-72,68,-88,51,-8,-26,-8,-105,12,-105,12,-24,88,52,72,68]],
["gold_coast","Gold Coast",-1628,2838,8,35.2,11,"white",[-88,-10,88,-10,88,11,-88,10]],
["orleans","The Orleans",-2413,1352,20,73,22,"cream",[73,-38,73,-15,16,-15,16,91,-7,91,-8,-16,-81,-16,-81,-38]],
["westin","The Westin",794,2645,-19,51.2,16,"sand",[-64,-7,61,-11,61,-8,67,-8,68,7,-70,11,-70,1,-64,1]],
["platinum","Platinum",1043,2474,-22,51.2,16,"bronze",[-9,3,-8,-43,18,-43,17,27,6,27,6,33,-26,36,-26,4]],
["virgin_1","Virgin Hotels, Canyon tower",1703,1973,-25,49,14,"white",[-61,10,-60,-11,60,-11,60,10]],
["virgin_2","Virgin Hotels, Opal tower",1765,2133,-27,49,14,"white",[48,7,-46,15,-48,-7,46,-15]],
["virgin_3","Virgin Hotels, Ruby tower",1836,2039,-27,34,11,"white",[-61,-77,-41,-75,-19,-66,0,-50,14,-28,21,-3,35,94,19,96,18,89,10,85,0,-2,-10,-30,-36,-53,-61,-58]],
["park_towers","Park Towers at Hughes Center",1364,2717,-24,70,20,"cream",[-12,-14,-2,-22,12,-18,22,-6,15,-2,15,9,6,11,5,22,-3,25,-15,19]],
["park_towers_2","Park Towers at Hughes Center 2",1405,2773,-25,70,20,"cream",[-21,-4,-32,-8,-31,-11,-15,-13,-4,-10,-1,-17,2,-17,3,-13,21,-12,25,5,14,15,-20,12]],
["wells_fargo","Wells Fargo Tower, Hughes Center",1616,3049,-27,70,18,"bronze",[3,24,-4,24,-24,5,-24,-1,-4,-24,4,-24,25,-2,24,3]],
["desert_blue","Wyndham Desert Blue",-829,3416,-5,54.4,17,"sand",[-41,24,-42,-2,-20,-3,-3,-10,26,-33,45,-18,26,3,12,11,-16,22]],
["resorts_world","Resorts World",747,4800,-20,205.4,59,"red",[101,-62,65,-38,27,9,15,33,-12,49,-42,51,-75,47,-123,29,-113,13,-79,25,-48,31,-13,30,-4,26,24,-25,43,-49,90,-81]],
["resorts_world_podium","Resorts World casino",735,4716,-20,22,3,"white",[-146,-26,-101,-11,3,-61,-37,-235,68,-240,81,-90,180,64,21,163,-18,111,-21,170,-45,135,-89,158,-113,113,-182,149,-199,117,-128,81]],
["circus_skyrise","Circus Circus, Skyrise tower",873,5210,-24,92.8,29,"white",[51,-16,6,7,11,15,-1,21,-6,12,-41,31,-50,13,41,-33]],
["circus_west","Circus Circus, West tower",820,5131,-22,96,30,"white",[30,34,11,43,-29,-35,-11,-44]],
["circus_casino_1","Circus Circus, Casino tower",910,5084,-23,48,15,"white",[8,37,-26,-29,-7,-38,26,28]],
["circus_casino_2","Circus Circus, Casino tower wing",856,5100,-23,48,15,"white",[29,-3,-26,26,-35,8,28,-26,35,-12,27,-8]],
["adventuredome","The Adventuredome",720,5155,-21,38,0,"pink",[24,-37,48,-42,74,-30,87,-10,87,14,64,42,32,45,26,64,3,53,-26,90,-47,69,-65,36,-66,-27,-43,-67,-6,-95],{shape:"dome"}],
["fontainebleau","Fontainebleau",1358,5158,-28,224,67,"blue",[91,10,78,30,25,-6,1,-10,-32,12,-37,48,-65,65,-56,-1,-33,-27,-14,-36,7,-39,26,-34]],
["fontainebleau_podium","Fontainebleau casino",1377,5099,-28,34,6,"blue",[-163,-66,-219,-111,154,-119,153,139,52,139,10,112,48,144,-23,125,-97,146,-84,118,-194,-64]],
["turnberry_1","Turnberry Place 1",1706,5019,-30,145,38,"cream",[-15,32,-32,14,14,-32,32,-14]],
["turnberry_2","Turnberry Place 2",1593,5021,-28,145,38,"cream",[-14,32,-32,15,15,-32,32,-14]],
["turnberry_3","Turnberry Place 3",1709,5188,-31,145,38,"cream",[32,-15,-15,32,-32,14,14,-32]],
["turnberry_4","Turnberry Place 4",1592,5192,-29,145,38,"cream",[-14,32,-32,15,14,-31,32,-14]],
["turnberry_w","Turnberry Towers west",1866,5485,-33,138,45,"cream",[31,-25,34,-15,31,-9,24,-6,25,0,16,4,6,0,0,4,1,15,-6,23,-12,21,-22,27,-32,21,-24,4,1,-16]],
["turnberry_e","Turnberry Towers east",1994,5490,-33,138,45,"cream",[32,23,24,28,16,26,12,21,6,23,0,16,2,5,-5,0,-14,4,-24,-1,-24,-7,-32,-15,-29,-26,-10,-23,16,-4]],
["sky_las_vegas","Sky Las Vegas",1187,5244,-27,152,45,"blue",[13,-40,37,5,3,23,-4,35,-28,29,-39,31,-41,27,-27,15,-10,-33,12,-36]],
["allure","Allure",1387,5835,-29,142,41,"blue",[-36,2,-22,-12,-9,-18,16,-16,37,-3,31,17,7,9,-5,9,-28,19]],
["hgv_boulevard","Hilton Grand Vacations on the Boulevard",1214,5329,-27,123,39,"cream",[6,-44,22,-41,-3,43,-21,38,1,-37,4,-36]],
["westgate","Westgate",2073,4975,-32,114,30,"white",[26,-40,115,-41,115,-15,21,-16,10,-11,-4,3,-67,112,-88,99,-19,-19,-20,-38,-37,-69,-15,-81,4,-51]],
["lvcc_west","Convention Center West Hall",1538,4728,-28,34,3,"white",[-190,-178,-131,-178,-107,-142,0,-143,6,-161,190,-162,48,207,-116,207,-106,179,-138,178,-76,40]],
["lvcc","Las Vegas Convention Center",2126,4364,-33,20,2,"sand",[-274,150,-130,149,-170,-68,-151,-182,-191,-286,317,-298,365,-266,363,-189,-58,-188,-59,-118,-4,-118,-36,-46,259,-46,259,119,162,119,163,199,-17,157,-17,307,-323,307,-325,190]],
["springhill","SpringHill Suites",1704,4846,-29,76.8,24,"sand",[27,-9,28,9,-30,10,-30,-8]],
["sahara","Sahara, Alexandria tower",1655,5649,-31,78,24,"white",[11,27,-8,28,-11,-26,8,-27]],
["sahara_podium","Sahara casino",1629,5639,-31,18,2,"white",[-153,-27,-131,-56,-61,-3,-19,-5,-8,-51,48,-53,47,-72,-107,-64,-109,-119,125,-130,127,-91,82,-89,121,4,125,119,-56,132,-109,5]],
["strat","The Strat",1707,6203,-33,350,0,"white",[0,22,-13,18,-21,7,-21,-7,-13,-18,0,-22,13,-18,21,-7,21,7,13,18],{shape:"strat"}],
["strat_hotel","The Strat hotel",1640,6243,-33,76.8,24,"white",[91,92,70,93,70,61,48,8,34,2,-19,23,-83,-14,-89,-93,-70,-95,-66,-25,-54,-16,-42,-17,-18,2,36,-20,61,-10,87,50]],
["palace_station","Palace Station",-100,5660,-17,67.2,21,"white",[50,-23,-32,42,-50,17,36,-42]],
["circa","Circa",2583,8950,-36,140,35,"black",[38,43,17,55,-38,-43,-17,-55]],
["circa_podium","Circa sportsbook and pool deck",2617,8934,-37,34,7,"black",[-66,-32,13,-75,69,31,-14,74]],
["plaza_south","Plaza, south tower",2427,8811,-35,72,22,"white",[-40,9,26,-26,32,-25,39,-8,-30,27]],
["plaza_north","Plaza, north tower",2485,8920,-36,82,25,"white",[-18,23,-27,5,-12,-2,-10,-7,-14,-28,-4,-33,2,-24,10,-23,11,-2,27,9,17,25,-1,14]],
["golden_nugget_rush","Golden Nugget, Rush tower",2565,8615,-36,90,25,"gold",[20,69,-1,30,-12,36,-45,-25,-28,-34,-23,-25,-15,-30,-18,-36,29,-61,38,-44,-9,-19,-13,-25,-21,-21,-11,-2,1,-8,37,60]],
["golden_nugget","Golden Nugget",2661,8726,-37,44.8,14,"gold",[2,35,-33,-32,-16,-41,11,7,29,-3,38,16]],
["the_d","The D",2834,8643,-37,122,34,"red",[-20,-17,-7,-24,-1,-22,18,17,3,25,2,16,-1,18]],
["fremont","Fremont",2780,8826,-37,54,14,"white",[11,41,-28,-31,-10,-40,28,32]],
["fremont_podium","Fremont casino",2821,8825,-37,13,3,"white",[27,56,-11,77,-69,-30,15,-75,69,34,43,47,32,33]],
["four_queens_1","Four Queens",2758,8753,-37,51.2,16,"white",[-24,3,16,-19,25,-3,-16,19]],
["four_queens_2","Four Queens south tower",2775,8690,-37,58,18,"white",[-26,-8,-10,-17,-3,-5,19,-16,28,0,-10,20]],
["binions","Binion's, the old Mint tower",2692,8883,-37,83,26,"white",[-16,22,-27,1,16,-22,27,-1]],
["downtown_grand","Downtown Grand",2976,8947,-40,48,15,"bronze",[4,26,-21,-20,-4,-29,21,21]],
["downtown_grand_2","Downtown Grand annex",2939,8972,-39,60.8,19,"bronze",[1,25,-20,-15,-1,-25,20,15]],
["california_1","California",2692,9032,-37,38.4,12,"white",[-13,-34,11,13,15,11,13,6,28,-3,36,12,10,25,7,20,-2,25,-29,-26]],
["california_2","California west tower",2660,9082,-37,48,15,"white",[-17,-53,34,44,16,52,-33,-44]],
["main_street_station","Main Street Station",2628,9230,-37,51.2,16,"brick",[33,-6,-24,24,-34,5,23,-25]],
["ogden","The Ogden",3145,8696,-42,73,21,"white",[-30,40,-50,3,31,-40,51,-3]],
["juhl","Juhl",2522,8046,-37,56,18,"white",[-31,2,22,-26,27,-17,22,-10,28,1,-19,25]],
["newport","Newport Lofts",2234,7768,-37,82,23,"white",[31,10,-9,31,-31,-10,10,-31]],
["soho","Soho Lofts",2431,7597,-38,62,17,"brick",[-33,33,-44,7,30,-33,34,-31,44,-7]],
["city_hall","Las Vegas City Hall",2340,8420,-35,47,7,"silver",[-22,44,-58,-26,1,-26,30,-45,56,5,23,22,19,15,3,44]],
["bofa","Bank of America Plaza",2753,8400,-37,68,16,"bronze",[27,16,-2,31,-26,-14,-10,-22,-12,-27,0,-33]],
["justice_center","Regional Justice Center",2522,8322,-36,67,17,"stone",[5,34,-26,-22,-5,-34,25,24]],
["wmc_a","World Market Center A",1645,8470,-33,45,10,"red",[-71,-49,-4,-85,71,49,5,86]],
["wmc_b","World Market Center B",1505,8436,-31,72,16,"red",[-46,15,-66,-20,-49,-29,-49,-43,-19,-45,19,-66,30,-48,41,-48,44,-20,66,22,47,32,47,42,30,42,-18,67,-30,45,-44,46]],
["wmc_c","World Market Center C",1555,8579,-31,72,16,"red",[-34,44,-79,-38,-2,-77,14,-48,90,13,7,77]],
["airport_tower","Airport control tower",2960,-727,-25,107,0,"white",[0,9,-6,6,-9,0,-6,-6,0,-9,6,-6,9,0,6,6],{shape:"control"}],
["terminal_1","Harry Reid Airport, Terminal 1",2172,-741,-16,18,3,"sand",[-153,-18,-65,-43,-94,-55,-51,-148,-103,-179,5,-142,135,-171,156,-127,135,-78,201,-51,149,66,83,36,140,-126,101,-101,-64,257,-97,247,-77,115,-134,103,-209,157,-227,132,-132,65,-71,109,-67,58]],
["terminal_3","Harry Reid Airport, Terminal 3",3385,-600,-30,22,4,"white",[-327,25,-350,-43,350,-43,325,26,239,26,239,50,-241,50,-241,25]],
["concourse_d","Harry Reid Airport, Concourse D",3315,-1084,-26,20,3,"white",[-229,-141,-200,-169,-58,-26,13,-51,51,-25,201,-165,222,-141,98,-15,98,26,198,94,196,131,136,157,62,48,-24,49,-71,50,-130,144,-173,137,-194,80,-105,25,-104,-16]],
["a_gates","Harry Reid Airport, A gates",1901,-640,-15,11,2,"sand",[-113,-32,-110,-68,10,-8,134,-79,21,7,29,117,-3,101,11,30]],
["c_gates","Harry Reid Airport, C gates",2445,-1109,-17,11,2,"sand",[-123,238,-138,197,57,-175,112,-149,24,47,7,-18]],
["south_point","South Point",-56,-8905,33,88,25,"sand",[95,-12,95,12,-95,12,-95,-12]],
["durango","Durango",-9747,-3077,137,66,15,"bronze",[12,55,-12,55,-12,-55,12,-55]],
["o_7c163","The Berkley, Las Vegas",-963,-5660,39,30.1,0,"",[-48,-22,1,-5,53,-13,62,7,-1,18,-64,-4]],
["o_67394","",289,1422,-4,38.4,12,"",[47,-23,54,18,-53,21,-54,-20]],
["o_c11d9","Park MGM Self Parking",-379,1445,-2,30,0,"",[97,68,-97,67,-97,-68,97,-68]],
["o_25137","",1036,1675,-20,44.8,14,"",[-49,-5,48,-9,48,11,-42,11]],
["o_7d8a4","Miracle Mile Shops and Planet Hollywood Self Parking",571,2056,-12,30,0,"",[-32,-94,36,-95,36,94,-37,93]],
["o_b0739","",4299,2655,-54,31.2,0,"",[-26,19,-37,19,-37,-15,-13,-15,-13,-38,20,-37,20,-25,31,-25,31,31,-26,31]],
["o_da843","Residence Inn Las Vegas Hughes Center",1676,2696,-28,35.2,11,"",[-7,-11,-26,6,-39,-8,-5,-31,32,9,6,39,-4,28,13,12]],
["o_808c4","",467,2727,-13,32,10,"",[-15,6,-11,-8,15,-4,15,6]],
["o_50522","",467,2859,-13,32,10,"",[-11,8,-16,-6,15,-6]],
["o_43aa9","",1474,3020,-25,30.7,0,"",[-29,18,-29,-17,32,-17,32,16]],
["o_bf8c2","",1456,3135,-24,30,0,"",[8,1,-1,7,-7,-1,1,-7]],
["o_96efa","",1860,3603,-30,35.2,11,"",[-29,-21,29,-21,30,21,-29,22]],
["o_ba2b1","Mark One",3023,4302,-41,48,15,"",[15,-13,16,13,-16,13,-16,-13]],
["o_ccad6","",2701,4304,-37,35.2,11,"",[-38,-10,-40,-26,3,1,42,-25,43,-11,23,-1,16,27,-15,28,-19,4]],
["o_ea652","Regency Towers",2981,4635,-40,97,28,"",[-44,41,-22,-58,28,-45,41,9,32,50]],
["o_f8f32","Hilton Grand Vacations Suites - Las Vegas (Convention Center)",1985,5367,-33,38.1,0,"",[-33,3,-2,4,7,14,4,-35,22,-35,19,24,-34,22]],
["o_11ac2","",1124,5474,-28,48,15,"",[-8,13,-37,12,-35,-27,31,-29,28,34,-8,33]],
["o_7eab0","",73,5932,-20,38.4,12,"",[0,-22,17,-13,16,6,3,20,-19,11]],
["o_ec788","",1889,8202,-35,30,2,"",[-3,-6,-3,40,-11,-10,17,-21]],
["o_f6922","",1911,8215,-35,30,6,"",[-25,27,-25,-19,-5,-34,25,-16,15,0,27,7,2,48,12,-6,-1,-14,-16,-5,-6,45]],
["o_490cc","",1909,8227,-35,35,7,"",[-15,10,-14,-17,1,-26,14,-18,1,31]],
["o_d4f17","",1888,8253,-35,32.5,6,"",[-10,-11,9,-8,9,7,-6,9]],
["o_e69b5","",2549,8312,-36,51.2,16,"",[-1,15,-12,-6,2,-15,12,8]],
["o_66bdd","",2661,8469,-37,35.2,11,"",[-14,19,-24,1,14,-19,24,-1]],
["o_90103","",2784,8561,-37,38.4,12,"",[-13,22,-26,-2,12,-23,25,2]],
["o_db24f","",2330,9152,-34,51.2,16,"",[37,-10,32,23,-36,8,-27,-26]],
["o_a04f3","City of Las Vegas - DSC",-95,9390,-19,33.1,0,"",[22,21,-21,21,-21,-21,22,-21]],
["o_b302a","",6675,9651,-104,31.4,0,"",[-25,5,-20,-13,4,-13,15,-25,22,-18,9,-4,23,17,-4,12,-15,24]],
["o_d7ec8","",6513,9656,-102,33.5,0,"",[-10,-5,-20,-23,-9,-11,18,-17,24,0,14,21,4,10,-20,20]],
];

/**
 * Every building that matters to the skyline. The named resorts come first, then ("o_...") the other buildings of 30 m and more.
 * extras.shape, when a plain block with the outline will not do:
 *   pyramid   four faces from the outline to a point          spire      a square needle tapering to a small pyramid
 *   sphinx    a lying lion looking along `face`; only the head has the full height, the back is half
 *   turret    a round tower whose top third is a cone in `roof`
 *   stadium   a smooth black bowl with a rounded edge         ballpark   a `bowl` m high ring, `arches` steel arches of `span` m, open towards `face`
 *   deco      stepped setbacks to `height`, then a mast that ends at `mast`
 *   eiffel    four curved legs to a point                     balloon    a globe on a short stem
 *   cupola    starts at `base`                                wheel      radius `r`, its axle along `face`
 *   campanile a square shaft with a pyramid roof              sphere     radius `r`, cut off by the ground
 *   guitar    see GUITAR; the broad sides look along `face` and away from it
 *   dome      rounded over the outline                        strat, control   see PROFILES
 * extras.base: the height it starts at. extras.lean: degrees off upright, positive to the east.
 */
export const BUILDINGS = ROWS.map(([key, name, x, y, ground, height, floors, skin, outline, extras]) => ({ key, name, x, y, ground, height, floors, skin, outline, ...extras }));

/** Side views of the turned shapes, as [height, half width] pairs from the ground up. */
export const PROFILES = {
  strat: [[0, 22], [30, 15], [70, 10.5], [150, 8], [225, 8.5], [240, 12], [246, 22], [262, 28], [270, 27], [277, 18], [281, 9], [285, 4], [300, 2.5], [350, 0.6]],
  control: [[0, 7], [80, 6], [86, 11], [98, 11], [101, 6], [107, 0.5]],
  eiffel: [[0, 32], [14, 25], [30, 19], [31, 21], [35, 16], [60, 10], [62, 11.5], [66, 8.5], [100, 4.5], [142, 2.2], [145, 4], [149, 3], [165, 0.4]],
};
/** The guitar tower's front, the same way: two bodies back to back share this outline. Drawn from the published pictures. */
export const GUITAR = [[0, 40], [12, 46], [32, 48], [55, 45], [80, 36], [100, 31], [118, 31], [140, 35], [160, 38], [176, 36], [184, 28], [188, 22], [195, 15], [201, 6]];
/** Tower cranes at the ballpark, [x, y, height]. */
export const CRANES = [[330,780,105],[505,815,110],[470,960,105],[318,935,100]];

/**
 * The rest of the city, for far blocks in the haze and the carpet of lights seen from high windows. Square cells of `cell`
 * metres; row 0 is the northernmost, a space is empty desert. Read it with fillAt.
 */
export const FILL = { cell: 250, x0: -9000, y0: -9500, nx: 72, ny: 98, rows: [
"ZHQRPH6 HIfI?>>PG>5RS>GGPYZQPGQQQ>6GPHIZYPQQPP>S -@>-7o-7g>Gp,Y>PPPG589q",
"eZQHQQ?-H]ZH>575>>ZY65GGPYYZYYP?GGG>7[fQYQYPH[S-7@, ,?J/I6GY,>PGPdGq69d>",
"QZdQe@>QQRQRG>H>>>YYH?>>[eeYdYYQZeG]CHdPQfeYQIJ7 -7-J68AH >ZL]5>PP5J,h@7",
"HQZQHQIMAS-HG>>Q?ePP[H?RH@5HQnPIe>>I:>PGGfI-RG    /876/HRI>HB  5GJS5nIL7",
"PZe[o8  /qT7oP>P[@RQeIA   9B6@6?A JRn>qr-TSg 5A@,C  I->QHPQGGZ_77IRq m,,",
"?eIR[6- 7>PQZPPZQHfPG@I,          RSK[ 5A9B.,@,6HK9J.5YYPP>G>>P?RIf@^2p ",
"RR[?f 6 KIIZZPGI>HGGGQe[8K9    9  ^p> B -6,  , RpJ1@.QPPYPPG,@Y5GdQm.rm ",
"R[RIR[@A@DLf[ZQPQ?HGGHZ[RJA0  / 8I-p,-s,,G>,>I>@7[6I>GGPPGfH65P>PG5>?@IS",
"QIIfRJ?q6TUpRZZYG>>GG?IRJHBA8   :2p,55 5>PG@GPP[8:@6PYGGPGG765PPPG,>6m I",
"dQI@ZJIf[I6oZZeGf6PPZP5>>?. @@    8ppHPG0GPPGPY5AR6I6]PGP>YPPPYG?PP>HP-A",
"[HZQ6RA7@QRRZPHQYR[ZQG>>?67-II-   8p>[G,6@GG>>G?K6.QQ5R56GPPPPPf9>GGI>GG",
"fZdQRR,q@ZRSZZefPPPYYGGGGYZJ0p    >dPPPAJGGGPYPR?-@PgA,MTGPPPGPGQ>5>>,PP",
"fZ[Rg[/,[fAJSp[fYPQYYPGGGPQR.9-/  >YPPPYP>>GGG>557>G>6@]@PGPPPGPGG>56,H@",
"??HI@7J@9S,/RQH]ZZIRIGG>>HPP[.,,IAI[H>>GQT>QH>>5 -566R7S-GGGPPQHRG65?7>H",
"[HR[[fRnGK-?YP5f[[ffGGG>oddY>?-P@SRffP^_8R[6GPG?,G5RHGfR]ZPPQPYQZP[HZ@?G",
"IQZZZ]QmYHI[dYGYPQZPGGG6RodP5G?[GfHQYddH7?QQPPP??G,,PGR[PPPPGPP>HYPGPR>Q",
"QZRZeIQZP5I6GZ]YPZPYPPG6RfPPG>>@>GGPPGP6GPGZGG@:H@.^YPGPPPPPPPYHI>PHPHAV",
"PYZRfZYGQYRR[ofYQfQYGHGH-5,  >YPPYR_dG>>5>IA5>5JZSA ,-,JHRZPPPGGP>ZGHRGP",
"PZ[ZQfQ?ZZHdeYPPZ[QPGGYGP . ,PYPPPGIYG>>>GPf5I5.??Ag]>pH>[QPPPYPPP@GPRZd",
"Z[fQZ@gQQYHnfeYZeZeQYGPY>  Q5PPPPGZdPRH>??RH>65-6R7<@HYPPG[PYYRQYPGGGHPP",
"....-7HZZZ?]dQPQQPPYZGPP>IPPQYP>5Z6JHI7/,QGP?>.@Q?@h/HPPPGPP,,9?Y?5YP>QP",
"7-7677A[@  9eYPdQPPYnYdYGQQYZPYH5I@9?A,-,R@-.7^IGL,8?HGPP>R?. 2?Zg6YdGdd",
"[[eeZQfee> 6eZGZZPS[ZHZYQ[]G>, 5>GGC@,??,Ar7@68,U6GHSPeYP[HQH6fRnCdYdHdY",
"QGPPZGQZQJ@@?5H@766GJH?55 - ,7,,, >Q@HYZ@S   Ns1K9?HJPYPeI?R>-R7RSH[S?IQ",
"YYdZdPYYPPRPQQJYYZPPYP[eI[] o.L HHZdQYPQ]@ 9igps_-5QHGPPGQGQH  ?YYGGPHoR",
"YZP6]QYGYPQYZQ,YYYYYPdRSQGP>ASJ6QQPQGPYRAAt_U:rqrg@]AGPG>-@R-  5GGPPR@QG",
"YZPP?PYPPPGPYQYdPQGYRPnBNZPYG5,GGHG?>PPSq 8jTjjDJ^?JIGGG?@6R-775GGPPZRPG",
"PdendPYPPP]QGGHPPPPYPYY[KYPPZR-G>7>H[J?A8_p@@@ig]QQIRHePZ?I/RS@IPPPYZZYP",
"QYenY6YYPYZQPPPPGGH>YYPI^P>PZ56GH?H?[JrB?]8IRRKQT[RGG>QZYI?[IpZ?P>PPPQPP",
"fQZH>5PPGP]HoZQRHGRIQG^fHPGG7[RHHf[fS^sh-W R@IIfRZQHQQfQ7QGIZooIZ@GGPH]I",
"oeofYmm[QfZQ[o]9?@JIAIGQI-AIIRG>HG?HQHGA77@[VIRGQIZG>g[GQ76[@>>>G,I@6@6H",
"YQR57?QH?QIRfZCVH7H>GdYY]pp?IRHPYPYPG?QP,-r[I[PPPGPPQfYPPI]nQPGPP>PPPJHP",
"ZZQ@?ZZHHH:[[p,T6]>HH[YZ[ZPGGoGGPPPPP>G?7@R[@YYYePYPPYYYGZ[>QpZddGP>PYGP",
"Q?IQ?[RHH?6Q> ?GPH>>>,ZI]PQPRPPPZQQPGGG6IRI?ZYYPPLPYYYYYPPYZ6IPYY>ZQGPPP",
"R@ZQQHfHH.HHG >PZR>5>?R@?ZPPPPneenRQGP?]^QcIfdPYYIQYPPYP>GZP>?ZmdGQYPYPY",
"QHIQQH?????IoZZePQ@>?QfSIp[YPeogZoSZ_IJRrIs7PY?HSPdYPedQ66JPP??GY5YGGPGP",
"JIRIQQH[IQI8@I?ST6IIIIT7ISHPYG?CQ>^7.8?@ULS?QQJRS?f[II[R@o,QJ7IRHAG>?[Z[",
"pRoRIMfZHIUR?RHH@RpH5H[ffZZYPY[RYZQSr]78,, ETnR[]7gooeJIZZgGZfS5?-GYPSI[",
"AIIR?HRQ>>>QH5G?GR[>5JH[[PPennYnd@IARoTU=. 4@S@I.LIPPGH,APZPPYPG. GGPGPe",
"YPdY?QHQ??>>H6?>>@??7ZeQZZQIH[YmmH@In]Mp9 9M8gIR?T[PGPo]IPQGYPPG57?PGPYQ",
"eZ[ZQIQHGQ>PGGGGGH@?QYPPf[fr?fZ[nIAo[7s,9 -Kq/ @Rg]PPPPYZQQQZeQPZ6-GhYRY",
"eZeeRQHIHQHHGG>GG?6HGPPQ[IfPenQf]]SoRs 8@A  8;6?IArGHPPPIHQ?ZHQPPf-7rYGP",
"oZeeQQQQHQR7Q>G>G>SHHZZ[J]HRZfIdp7@^L  8iJ^/,,8K@CAQGGPYJ@RSIQQPYRRI6QPP",
" @ZPQ.7-RQRHHHHGIIQ>Hgf[GYo[[@nLQ7RSC  K   9 97?R@GPGG55QQf@@pRPGQ>5Z@8Y",
" 5ZnP .,QHYHHQPQ?JQRIS[QHQR]Ip@II6/J  .p  .rRJ^[f7>ZG,6@ZeY7ZfZZdZP>Ye8S",
" HddY,  .Sg?nYPYQHQZHoI[p[fRRoRRnH8nspppq  RRK[opJpQP,Q6PHZY[o[PYGPY>PR^",
" 6ZZQ^5>PQ[HQQPPYQZYPZQHYdd[[oH7->7  8 X :/R[oI[AAJ]>?-6IHZQd[[oQ[e55YQR",
".IeeZA?ZPQQQZRPPYQZZYZZQddd[[pSp -N--tNp,]sTRe_TRJg[R>>PYQPHH?@ffeGh,PYZ",
" >mfH-?dQHZQZPHYZ[QPGZf[nddR[ppsJ@bN<s/0qaMSQ]86q][eRQQ?IQZ?Q]JZPRpn6QPY",
"8PY[I6?[GHYH[IIQeIIIRHSHeZ]68^8 .  0Su;NM:MAKT^/@8]SSKAZTQRTI@HZ??QQ0@ZY",
"fR[[RPQPPPYZYZH]5I[opISg[fQR[JAT../D80lAqK K];-Ss[JgSpSQZZS[gff>PHYY,-YP",
"?YPRRQQQZHYHZQPPP[]]ff[fRSQo[p@[pR/t/30 N@IEMBhhi[RoogRIeY[PZZPHPGYYP?ZZ",
"5YdY[YYGYQZYZZQPRQgRJfZZJ5,IRpKHJNlBB O03@a7A-]ShAARHY[RQQHQHQQQGGGPYGPP",
"QeZeQPZ6HPYYZQPPPYYdYfmmqISof6Ro8T ShB_9p[oR@@6ir8ZQHGQQRmZYY[HQI?SHYGYP",
"QnnnZYZQYQYQQQPYPPPYG7>?oprSI6I7[@ 8B^Tr@6V ,7N^AiRQZYQQIZHQZZQZQGPPY>YY",
"RZZZZZQZHPeRZQQPP[PYP,  7. R7_@6 .3   Cs.    0.iC?R[RZ[RgZ?QRfff?IPPR6nR",
"6@II@Q?QHQ[RRfQPIR[Rgfo[Q,H_SJ7AK9X/8 VS^/  8I6HpRff]oHISI[@7KI>QHPP>-G>",
"@IIHH?78.@II[IRY[R[[fff[@[[R@@]qpHA/,.pB     6>PZQfZf[ZfZHHfp]6HQQYYY5>>",
"@RIIIR7I6R@[fo[dZPoffff[Rpf@.p[Rn688  AT0     >PeZ[[YPPP?>5Zf[RYPPYYQP>>",
"7@IH@?HIHf[IIeZZIdfZQnR[I[f-@fR[ ,F-06 T   1- HPPQQIQPPP?>?QHHQYPPYHPGG@",
" -PQYGdYH?@@oeQQ6mZ[Q6JS-I[SSpgo, /.7-D     7 ,>>HZ>HPPP>>QHHQPZPPGQYPPQ",
"  m55YdY,m,75>Q?R?QPYo]pRpg7?IAP/  ,/ ;       0  u0 6PGP?>HG>HHHYPQ>QYYQ",
" .R6-P?@[GZB?6?QIQH??@..A^H9oRR[9  .-C2    - r :-  9J_55A5GQGRRQGGHH5>P>",
"?6[RH6HIPPP@.,,6>65H66gBA.J9h7SRJ0 87B    - L8B    /9T^.IV,6HHGG>HZH>?G>",
"Z6GG>Q>YQQZ6?-5-,->?-?R[   JRop[S6  /1    0  _       Kq6[SH-[J8QHHeHHG?9",
"H>ddH]H6?PHR.8-56-H557RJ1  Agdgp75  -.         0       .D?fR@@YIQH>65>@8",
"A>Z>M.?H- >@76-,6 ??>8<I:7 Tg]gSS?                      /JfIooIpppf@B]gp",
" >d-5HhoPphHS7J9A@@H?-78@J@AQ@R]pJp.,                   ]g[fffRf@^pRRS]f",
"-Rd5r@gRRTsN9pp[8q6?7-,/J]7JHpp@S@J@          0  9 /- .-7RIRZ[@fRS][o@Ma",
"HSGJA.K8RD79Hq,R 8 ogqLA7Cfo[oprriCU/ B,SS^ShA@[ppIpRqKf  -@56?QHR[RIHR@",
"RRAoI.ZfHU 4  ,JA  -7 A   --7A]gJ rr-/,7sI]6R@hf]BgAZ]So -.->75>6PQ[oR[Q",
":G /,   Bfg56>g@  h Kgomo,--?I-,   S7   Kq?Hp[SU[gSU[h@[ , -6?,?HHYYZQ?H",
"5GTJI^ A8- A / g8T/pS  g,5H>>H>>,   - -8 ,  078qfeeZQ[ee5  6H7776QYYQ?76",
"qS[gg 988JS?SQ]QZHq,mrqr6G65HQ?6> A5,:.r--qDJH-^QZZZZZ[Z,,66?@76HHQZf7 -",
"]AZggq2.Q/J7U[QZnH8-op0rA@5.HH->[@g,.^777R]JSqK.IQQHZZ]g--?HHH?RIRQn[/ R",
"^9?G6q 8J?q6,[[YZIgq,f,15566,@>GRA -.K6II@gIQHHH-HQG>QRJI?6?ZQJHHHPQRIIR",
">8  7R.ddQHIYYg[YRHIKR6S5,55>55[P>   p?HZQfIIQQQHGQQGQg[]Q55>QGHGQHRff[Z",
",,  ?oZZeQKQeddQZQf[Yd>Q>65,655AI@B  A,6?5?76ZZQ6,HQP5HZ-8-@QQHZeQZ[SIHZ",
"  q -YZZPdHf[QZZZ[fQGH?QGQZ,,,>J[A   J??5>>56ZQQH@-HH>HQ??@RHQGZZQQZ[IQQ",
" 8 /IfH[ZdZ[[RA[dfdZQ6-ZPYY   >>AQ  .J6>>G5YYZZPZQ IZ>G>QefYYZQZe[[QQQZH",
"    ZemednmRZeRoefd66-6ZY6,I pdY      65G>?65YYdQH.HZG>>R[ZZQHZZZ[[R[Q[@",
"5, C8HZemdoJdeZfZPP6,67QP5 RP8@6.    8,,5.?6QPQQQQ-HQ>G>HQYZZQHRZ[[R@6?H",
"?-6?@IH6HQASgeYddYdQ6H?-G,5JgA6LhS-1 g>@6I?RIQQQZZ:HZYQ]RZYZZf@GHQRI@IRQ",
"?H@?HZZZ6RIHZZZdYPG6, ,-QQZA--7 /,,E:/56>>>HHZPYZ?CQZZQZQPZRQIRIIRR]S[[[",
",HR5HZeeee?IeZZee>p.5,,,[ZG.-  --,RgTB555>?HQPQY6,JQQQZHZZZHZQfZIII@@7@@",
"A7@H5@HIH?E?HHQZYG@,,7?[A@?,6. ?6 dmU9>,@6>PQYQYZZ[Y9?ZVSRIHQHRIeI@]@RRI",
"-2/@6HH-.,H?6?HQZ7B?771CIH6,76,5-,]G:,>>5>GGZQZHZQ@>n?Z_QQRZQQRRI@SRZR[R",
",8ASA?R6--QBP,?H6ApmR@@[6f?56.>55.]77,65,6>P?QZdZRoAY,IIQ[HZZQR[[[TARQQR",
"II . JJ-6-,IH6-/@C,.6?66H6,,-,,>>,j38fQQZZQHQQQYZQZ6,PRJ-6QQGHZZQ?^JS[[R",
"RR,.,HS?H6.@[f8< -HQQ>756,--, 7>6-]8Ag[YeZeZZZedeZn676HA/6QHQZ@ZZQ7J7L-7",
"P>-H@AIH6 ,,    /:?6>,6?,/,   H>6-q]CsfdeeRQeeZZZQ[]8SoA8  6>6-5]-a;7g]R",
"G?@8-S8- ,Y5-   ,@dP>5,.--- - HHI,?M/^ZYI7 Iee[IQQHH:R?IA,5@@->>P7sTA.IZ",
"HJr[8 .,-?K  ,-3 >>PG>, ,,6   ,?6,55,6PY   ]ee[ZZQZZZfe[S,>QSRJ?>GhQ]?SI",
"QQeZQ  ,8->AA,,  6PZQQ?-, A  ,, . HZAnZYfZY]ZQpnAQZQQRRfD.85,9QZP?eZZRfR",
"R[feQ -JJ ,->7.  6ZYQZ?6.T -5,0   HpAG>IR]R@[Rg[?IHIIZISIH?? 7IQQpfRQ[[f",
"QR[QH  ,R6   -   ?neHdeQ   6nQ5B5 p>7, -@[Z[of[IfJpof[p7I[Z6AR[eQZffQeZe",
"ZQeeQ .6@,      A6QQ,5?R   HZQ- , EO<,-@RR[QZQZfZ][[Re[f7S?I?ffnZneZQeZ?",
"nQYe[eZZneH      6Qg?-HQ-6?IQ8  --.  /H6IRHQQQQZYg[ZRZ[Z^8RQZR[oIeZfJ@-8",
] };
const CODE = "#$%&'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[]^_abcdefghijklmnopqrstuvwxyz{|}~";
const digit = Object.fromEntries([...CODE].map((c, i) => [c, i]));
const ROOF = [3.8, 4.7, 5.8, 7.2, 9, 11.5, 15, 20, 28];
/** The cell's built-up share of the ground (0 to 0.4) and its usual roof height in metres. */
export function fillAt(col, row) {
  const c = FILL.rows[row]?.[col] ?? " ";
  if (c === " ") return { cover: 0, height: 0 };
  return { cover: Math.floor(digit[c] / 9) * 0.05, height: ROOF[digit[c] % 9] };
}

/** Main roads, rails and runways: kind, width in metres and the middle of the road as x,y pairs. */
export const ROADS = [
["Las Vegas Boulevard","strip",36,[184,-6089,199,-2490,141,-971,120,1713,136,2617,195,3211,481,3813,3499,9516,3640,10097,3636,10741,3684,11029,4103,11602,4451,11924,6825,13651]],
["I-15","freeway",60,[-583,-5584,-550,-4076,-574,-176,-541,2524,-569,3423,-537,3720,-565,4018,-480,4627,-344,4930,1143,7022,1242,7330,1218,7618,1286,8222,1516,8831,1715,9129,2007,9433,2405,9721,2701,10020,2789,10630,2888,10925,3068,11215,3432,12127,4839,14508]],
["I-215","freeway",50,[-4948,-2744,-3165,-2636,-2270,-2540,-1966,-2584,-471,-3095,1634,-3088,2234,-3188,2536,-3307,2840,-3525,3142,-3917,3451,-4536,3643,-5521]],
["US 95 / I-11","freeway",50,[-4928,9147,-4041,9159,-2536,9099,-2237,9169,-1647,9394,-1342,9401,-740,9302,-443,9292,766,9366,1953,9173,2564,9322,2869,9265,3460,9040,4359,8535,4665,8479,6467,8435,6762,8381,7063,8243,7271,8047]],
["Tropicana Avenue","avenue",30,[-5228,924,-1318,1051,4104,1047,4996,945,7066,961]],
["Flamingo Road","avenue",30,[-5197,2555,-1899,2667,-1311,2661,-701,2541,1717,2532,7065,2644]],
["Sahara Avenue","avenue",30,[-5192,5841,-2189,5887,1712,5785,3816,5868,6207,5862,6788,6080,7308,6079]],
["Charleston Boulevard","avenue",30,[-5281,7507,7220,7464]],
["Spring Mountain Road","avenue",26,[-5229,3778,-690,3858,502,3762,781,3503,1687,3306,2295,3298,3240,3403]],
["Desert Inn Road","avenue",26,[-5302,4191,-1690,4291,-798,4253,-191,4452,718,4418,1006,4253,1908,4212,7024,4235]],
["Harmon Avenue","avenue",22,[-5208,1735,-1577,1857,-1313,1974,-1005,1860,-699,1841,-388,1851,-106,1958,498,1834,5004,1754,7104,1788]],
["Hacienda Avenue","avenue",22,[-5311,116,-2912,236,-478,220]],
["Russell Road","avenue",28,[-5311,-690,-2893,-572,-183,-609,2592,-237,4030,-319,4302,-521,4579,-580,6413,-564,7190,-625]],
["Sunset Road","avenue",28,[-5155,-2295,-2772,-2191,-1515,-2191,-343,-2288,3555,-2190,7109,-2233]],
["Warm Springs Road","avenue",26,[-5242,-3920,-2829,-3818,1713,-3833,4099,-3761,5007,-3836,7059,-3842]],
["Washington Avenue","avenue",24,[-5217,9928,7085,9927]],
["Lake Mead Boulevard","avenue",26,[-5268,11582,-2844,11540,-1964,12067,-1662,12015,-1369,11825,-172,11748,426,11563,7007,11570]],
["Decatur Boulevard","avenue",30,[-3003,-6117,-3037,6503,-2989,7109,-2831,7403,-2794,13058,-3032,13521,-2968,13678]],
["Jones Boulevard","avenue",28,[-4606,-5706,-4485,-2434,-4568,-650,-4535,3299,-4600,6879,-4571,7191,-4454,7471,-4434,8361,-4432,12283,-4588,13689]],
["Valley View Boulevard","avenue",24,[-1390,-6069,-1423,-3667,-1347,1740,-1474,7145,-1612,7427,-1622,9424]],
["Dean Martin Drive","avenue",18,[-1222,-5438,-916,-5158,-816,-4823,-864,-3009,-641,-2420,-618,-2124,-648,-922,-738,-615,-613,-2,-605,2102,-762,2386,-767,2695,-597,3179]],
["Frank Sinatra Drive","avenue",18,[-310,-765,-496,-155,-441,1059,-495,3140]],
["Koval Lane","avenue",20,[956,847,930,3419]],
["Paradise Road","avenue",26,[3034,-4948,2995,-2288,2735,-924,1759,2886,1779,5835,1941,6175]],
["Maryland Parkway","avenue",28,[3445,-6110,3390,517,3299,2620,3381,4420,3364,7115,3467,7695,3741,8207]],
["Eastern Avenue","avenue",28,[5059,-5465,4974,2676,5030,4187,4997,7181,5011,7496,5246,7764,5271,8083,5251,10701]],
["Pecos Road","avenue",26,[6679,-5962,6608,7563,6862,8190,6827,13721]],
["Fremont Street","avenue",22,[3173,8560,5291,7392,6453,6141]],
["Runway","runway",46,[4802,-1673,386,-1679]],
["Runway","runway",46,[1175,-1983,4377,-1980]],
["Runway","runway",46,[1524,689,370,-1795]],
["Runway","runway",46,[629,-1916,1769,539]],
["Runway","runway",46,[-2593,13514,-1075,13550]],
["Runway","runway",46,[-2530,13662,-1448,12606]],
["Runway","runway",46,[-1103,12569,-1970,13415]],
["Las Vegas Monorail","rail",4,[831,1089,598,1154,660,1389,647,2482,528,2608,532,3098,610,3157,921,3164,953,3415,1750,3425,1795,4751,1977,4991,1804,5265,1786,5742,2007,5761,2033,5591]],
["Mandalay Bay Tram","rail",4,[85,939,37,842,26,786,26,693,71,506,70,325,48,267,-23,174]],
].map(([name, kind, width, line]) => ({ name, kind, width, line }));
/**
 * The mountain horizon from four standpoints on the street. Three layers, nearest first (5 to 22 km, 22 to 42 km, 42 to 90 km), each one
 * character per half degree of bearing from north, clockwise. From Mandalay Bay:
 *   near  Sunrise and Frenchman Mountain (52 to 64 degrees), Black Mountain (138 to 152), Blue Diamond Hill (258 to 275), La Madre's foothills (304 to 314)
 *   mid   Gass Peak and the Las Vegas Range (350 to 15), the McCullough Range (145 to 180), Mount Potosi (238 to 250), Mount Wilson and the Red Rock cliffs (265 to 288), La Madre Mountain (289 to 305)
 *   far   Mount Charleston (293) and Mummy Mountain (299), the Sheep Range (350 to 12), the south McCulloughs (180), Arizona beyond Lake Mead (55 to 110)
 */
export const RIDGES = {
south: { label: "Mandalay Bay, street", x: 0, y: 0, eye: 2, layers: [
"++++*+*******))))(()((((((((((((((''''''''''''''''''''''&&&&&&&&&&&&&%%%%%%%%%%%%%%%%%%%%%%%&&'(,253/..-12248;@DFDBBGJJJIGDB@?=:874443332221///.,*****+-.--+*)))(''&%$$%&&%%$$#########$$#####$$%%&&''(((''''''(((((((((('''''(((())))***+++,-.27<>@?;779<>ADEFFDDDCCCDDDDDCCCCCEEHHFDGGHHHGFHJKNNPQUWUPNONLKJHGFGFFEDBA@?>=<;;:99887766677678:::<<?A?>ADEC@><;98889:::89;<=;<>=<<?BA??@?????AGIJIHGFDBCB@@A@@@@BEFDEEDDCEEDDB@ABBBCCEGFGIHGFDB@?>===@FHHIHGGGHEBAAA@@?AAAA?>>>>>>??@@@@???@@@@?@@@@@@BEFEDEEEEEFFGGHHIJJJJIIIHHGFFGHJLLMOOOQSTUWXXXYZ[[ZZZZZZZZZYYZYYYWWVTUTQNJEEEDEEEEDHLLKKKJGGHFDCBDGGGFFFFFFFEEEEEEEEFFFFFFFFFEEDCDEHLQTNHEB?<<>AC@@==:88776656;843332222221111110000000000//////....---------,,,,,,,,,,,,,,,,,,,,+++++++++",
"USPNNOOLLJLLKILMMLMJJFECABA>>=?ACDDBDGGDC@@@??;8:98:964459:<877533255232/.-/.--,.-.0/.0122100//.136::94111143210123212.-,,,,-.//00/.-++++*))*)())(.21-)('''((((&$##############$%&((('(+-+,+,---./12211346778899779::9978766788688777444545221/3555455789>@A@>?>A@@<:<;869<:6433344344455678:;<=>?AFKMOPRSTSQSSSPNLLJIHECAAA@>=<>?>=<>>=>@A@@AADEDAA@@AACDB?>>=>>=<==:9<;9:;;==>>@BBAAA@??=;:<;9888889:;;;<<<=<==>==<<<====>?@@BCBCDCDDEFHKKKLLNMLMMMNOPPQQQONMKKLLLLLLJHJKKKKKILNONMNOQRUVX^abfgiijjkjjmnlfddca]]XVVXYVVWVYZ[[[]^_a^^__][YXWWXXZ]]^ab____bdgecaa__bb__a^abbabaabcb^][[[^^bcceehhhgfeb_degjijkjnpomppmkjkhebbaffeb][ZY[]ZVTXVVWXXXURQNMLLLKJJIIHGD?>><:98887766655544333222111000//00011122334556789:;>AC?D>B???@@BGKMONORSRSUWV",
"KLJIHHGFFGHJKIHGIJKLLJHDB@?@A><=<<8896433222435533433110/.-****))))((((((((*+*+-/..///0//.-..--------..--02124543447669<:=?<=>;:;7542/0.-0///,-,**)*,-,-,,+,-.-,+,+**))+-/0../0/11112332220144589:9:9<<:999:;9864534322212213321///.-...-,,,,,++++,-----.-,-./0./010--./1//020/000..///11111111123343567788987755330/.../0..-...//../12111234797676765444466789<;=>?BADEFFEB?===;:98877789<<8965545320000/.....///0111223456679;;<:>@@>?>;<<<>>>?>==>>????@@<;=<99:<=>>@B@><;:8888:;;<=;<>=;9:<=??<<<;:98888777776666666667777777777777888888899:<<==?@@@@ACCDGHIJIJKMMNKKKIHJKMKJKOQRTW[bbbccdfhghjllijjikihffdffgfjljffbc^YXVXXZ]ZXUSRQPQROOOLLIGFFGGGDB@@@?>====<;;;<:975211000/001134544553314454344346676899;>AEFGIJLMPQTUUUUVUSPOPPONOPPOM",
] },
mid: { label: "Bellagio and Caesars", x: 100, y: 2400, eye: 2, layers: [
",,++++++++++******+++++++++++*******************))))))))))(((((((((''''''''&&&&&&&&&&&&&%%%%%%%%%&&&'(*+.137;<;931/145459=BFHGEBDJMMLLKHFDBA?=;9755443332210/0/32.*+,-..-,+*))((('&%%%&&%%$#########$$#####$$%&&&&'''&&&''''''''''''''''''(((())))***+++,,-./5:=><868;;>ACECBBAAAABBBBAAAACDFECEEEEECEGIKIGFEDDDB@>>==<;;;:999988877655455544444445544444333333333333334667875778;>>=<<<<=<?DEEEDB@??>=>=<<>?BCA@@AABBAA?<::;<>BDBAEDA?=<<;:;>BDFFEDECA@??>>???>=<;<<<<<<<<=====>>>==>@BDCBCCCCDEEEFGHHHHHGGGGFGIGFGIJIHHKLMNNORSUVVWWXYZZZYYYZYYZZYYZYYYXWWVUUTQOLHFFFFEGLMLLLKJHIHFEEDCCFJLKJIJJJJJJIIIIIIIIJJJKKKKKKLMOPQQOOTZ[XURNKHDCCEDBB?>>=<<;;::9:=876655544443333332222211111100000//////..........-------------------,,,,,,,,,,,,,,,,",
"XVSQQRRPPNNPNMMOOOOOONIGFCDCA@?@ACEGFEEHIHEDBBAA@=:<:::<:7556:;>:7:66434752410/.//---../1/013221110//.///016;<95222110233220/.-.../00010//.,++,+*****)*)))'&&(***)((()'%#################$%&''(((,,+,+,---./1221134778889779::8878675797687676434545210/245444578:>@@>>=@?>;;==<;:9;8666778899;;;<=>>@DHKLMQTPMOPONOPNKIIHFEB@??><;<==<;<<<=?>>>??BB@?>>??AB@=<;<<;;;;8:99:;:;<<=?@???>==;99:9889::::;<;;=>=?BCBBBA@@@?>=>?@A@BBDCEFGHHIIJKKJJKKLMNNNONLKIIIJJJJIGHIIIIIGGILMLLLNOQTUZ]_cefghhhghkkidba_[[VSUUWXVUXYZZZ[]^_]]^][ZXXVWWXZ]^^aa___acefccaa_acab__aabbabbaabdb^][]]^_dddfgjiiihfebegkljmlqsqprspnmnjgeddiihd_^^aa^ZYWVUUYZ[[ZXUURPONNNMMLLKJJHB@>??>=:9::88777666554443332221111000011122333456789:==?BADFIKLLPLHGEDFKNPSRRVWVWXZ[Y",
"MNKKIHIHHHIJJKJJIKKNONLIFCBAABA>>>>;77764322255466445342110..-*)))))))((''''((*++*,././00///.----,,,,,,,,,--/121235544558769=;>@==?=;;864300/,///0/,-+**++---,,,+-..-+,+***-/0.-.//0//2111333221124569:9::;<;::9:;986453432121122422//.-----,+++++,,+--,+,,--.,,-.//./000,-.0010//..00-.../010101111233356667897665421/.-.0..---..//..0110012267757575443345577:::<=@@ACDEDB><<<:98776678:;88644443453111///..-./000111345568;:;:>>?>>=;;;===>====>?????>==<;<>?ABCDECBBA><=<<;;;=<<=<;;;<=A=;;;::::::99888887777777788888888888888999999::<<=>?@@@@BCCEGHJJIKLMNMJKJHIJLMIJMNQSVX_cccddegihikmnkjkkkligfgehhhglmkhhdea[ZXZZ^^[XVUTRQRSQQPNNJHGHHIIFECAAA@?>>=>=;<<=;74332211000001223464667543355644445677989:<?BFGHJLNNQRTVWWXXXXVSRQRQPQRQQQN",
] },
north: { label: "the Strat", x: 1700, y: 6200, eye: 2, layers: [
"45555555555444333322233344445555555554444433322222111000/////.........------,,,,,,,,++++++++***************)))))**,.0357;?A@A>:53225988985:?DHLOPPMJIJOTVVUVUSQOLJIHGECA?=;8877666655322320/./000/.-,+**)))('&(('&(*(&&%%$$%&&&&&&'''((())((((((((((((((('((((())))****+++,,,---./015;>=;8:;<>ACCAAA@@AAAA@@@@?><;;<<;::::988787666665556666666654444433222222222221111111011111111332468;;:::::98:<>>=<;:::9966576655555555555666776666788777998888:<<<;:999999999999:;<>@??@@@AABBCDDDDDDCBBBCEFEEDEFD?@ABDEGJNPSSSTUUUUUUUTTUSSRPMKIHGFEDCEEEEILLKKJIHHFEDCCDEEDDDFFGHHHHHIHIHHHIIIIJJKKLLLMMLNOPSW[[]^_^ZVQOMMLMLHHGECCCB@?>>>@@CC?;:::::999999888888777776665555444433332222222211111111111000000000001111111111111111112222333333333333344",
"ZWWVTWWUTRRUUUTUUTTQPMIHHGEEFCFHJLLKJKNOOLJGGGFEFC?>?>>=@@=;999=?AB>;>::7667;96753221120101123223465433332101111112234444445567:778:9968666555445520/...-110--,***+*(('*'')(()))*)'$$$###################$%&'(),-*-.--,,-.../12333578899:889;;989776898779878553555522/.2455455789>@@>>>?>;7<;<=<;:9;<;::<<>ABDDBCDDCBDGIKOOKMMLMLIGGFCB@><;:;<:;;:<=<==<==@@==<<=>@><:;::9977778989:;<><==;:99:=ABA@?;::;;;;<>@???>>??>;<=?>?A@ACDEEFFGHHGGHHIJKKKIHFFFGGGFDEFFFFCCEFIKJJIKNQTXY]_abbcccefd^]ZXWRQQRRUSUVVVWXZYXYYXVUVVUUVXYZ]]Z[[_ac^__^^]a[]_]]^______^_ab_[[Z[[^abddfhihihgfeiljlnrrprtqonnjffekkidcca_^[Z[[]__^]_^^^YXWUSRQQQPPOOOMLLHIGGFECAAAA??>;<=;:887776665554444333222212223334455566789:;<=@CEJKLNPRSTVVVWUTUUTWYYX[__^_bdecba]YYXZ",
"NLLLJJJKJIIJKIJKKLNPOLIGFEDDDBAAAA>:999621024775776666654221./.++*))**+))()(((()),-,+--,,+++++,+++++++,,,,,,,,--/14334468767568:98<?>@BA@@A>>;866212.-1110/-..++,-/.---,+-////---/00..-./0010./2222444443124569:;:;;><;::;<:96554432122224421/..--+++++++,,-,-+**,,,--..--/./0//10/101/./,-./0..../10101111223346567787645320.//.---.-//-./01000034675556443333456799;<>??ACCB@<;;:97766567::77543242453475331////000113455699:8<<>>=<;::;<<;;;<===>>=<;;:=>?@ABCCCBDFGFFIIKMMMLJKIHFBBCBAAAAADEFGFEEDECA@>===<;;;<<;;;;;;;<<<<<<=>??@@A@ABDFGIJKLMLLMMPPQNOPRPNLLOQSTX[bbbcdefhhhilnljikkkklifghghihmnmhifec][Z]aa]YXVUSSTUSRRQOMKHHGHIIFECDDBA@@@???=>>?=:6554433221110123232355766887553567766799:;<=>?BCGJJKMORUUWZ]]]]]^]ZXVUUVUTTTVUTTQQQN",
] },
downtown: { label: "Fremont Street", x: 2600, y: 8800, eye: 2, layers: [
"JHGGFGHHFCEDCDFILNNMLHEB???=<<<<;;;;:::::::::=@A@>?@??=>?>>@><;9854444332221111100000///.......-..-----,,,,,,-..----,,++++,,,,-/2568;@DDCDB@<74347::9:;:7459?DHKORTUURNLMPUY[[ZYZYWURPNLKJIGDB@?<98887776543333101110..-+**))('()*)&%%%$$$%%&%%&&&'(''''('''''''''''''''''((((()))))****+++++,//16<=:9659;=><:98657778535899757888875655433322222222222211111110000000///////////////00////0000000122112221111224542222223333333444446655555555666666677777777789:<====>>??@AAAAAA@??ACCBBBCA=>>ABA@@?>>=>>?>>???@@?@@@??>>>>?@BCDDHJJIIHFEDCCBA@@AABCCDDEEEFFFFFFFFGGGHHHIIJKKKKLNOOQTWYZ___ZWSOMMMMMJHHGHGFDCBA@@@ACDA=;<<<<<<<<<;;;;:::::999988887776666555544443333333333333334444444444444444444443445556677899:;;<<<;;;=@CD@=>BCDEDFIJHKJH",
"Y]^[ZXVVXZZZYZYXYVTROKMKJGGIFIKNOQQONPSTSPOMKKKJIIFC@BAA@@BDB?=;;<@BDFB>?@;<8689<<99755333342223334333676654444321122222334555555678;;9;??@BDA@BA>;8556651/0//..12//.-,,+++))())'()(*))*)*)&$$$##################$%&(+,/,('((+.----,-..//1233478899:89;:988766896679777543545321-.245444578;>?===>==:6;:<=?B???>>????>?ABAAAB@ADFJMIJJJJGEDDB@><:9::8:9:<;;;;;<=><;:;;<>;999778666678899:<;;;:8889>?>><::999::<><==<=<<::;=<>>>@@BBDDEFEEEEFGHHIGFEDDEEDCBDDDDAAABDFGHFILNSUWZZ]___^acaZYWTRNNONPSSSTTUWWVVVUSRRSRSUWXYZXX[]aZ[]]ZZ]YZZ]ZZ[^^]^][]^__[ZYZZ]^acbdfhghgfeikilrqpqspnokgfekkgcaaa_^]YWXXY[]^_b__ZYXVUUUUSSQQPPONMKKKIIJHHGEEBBBB@?@>?@?<:8777666655544443333222233444555666778889:;<=>BEGLMNPRTUVXZYZ]][[]__^_dfeefhikihgeb___ba]][",
"NNLLLLMLJJKIHIIJKKMNKGEEDBBABBCCCC>:7663211347869997687775233/./,+******+*))))))())+-,*****)**++***+****+--,+,,,,,--13544557798785663478;=?>@?@>>?>;876222..21110...+-.//.---+,,./0/.01/./,+../0110..1323344444323567;;:;;>=;::;=:9664443222223422/.-+-,++*+++++,+,-,**+,,---.,-../0//00//0/.0--./0..-.0100000011234545677653420./.-----..--./10//022536455432567676688:;>=?AAA@<::98665545699563332224335532000001111124446897;;==;<;=>@A@?=<;<<<=;;:::=<>?@ABAACFHHHGHJKKMOROLLJHGIHHGKNKHFIMOPLJGFCA?>===>BCCACDCA@@@?@>=>???@AAABDFGIJKLLLLMOQQPQSSPNNNNPRTW[aaabcdfgghhkmljijjkjkkhfgghhhknnjihdf_[[^b^]ZXVVSRTURSSQPMKIGFEFEDCCCDEB@???>=>;;<:97655443333321102123444455768688755457787999:;<<>@CGHLLMMOSUWZ^a_aababa^[YXWXXWVVXXXWVSSTQPN",
] },
};
const AWAY = [19000, 31000, 52000];
/** Elevation of a layer's edge in degrees above the eye's own level, at any compass bearing. An `eye` of 140 m lowers the near hills by 0.4 of a degree. */
export function ridgeAt(stand, layer, bearing, eye = 2) {
  const row = RIDGES[stand].layers[layer], at = ((((bearing % 360) + 360) % 360) * 2), i = Math.floor(at), t = at - i;
  const read = (k) => digit[row[k % 720]] * 0.05 - 0.4;
  return read(i) * (1 - t) + read(i + 1) * t - ((eye - 2) / AWAY[layer]) * 57.3;
}
/** The standpoint whose mountains to use for a place. */
export function ridgesFor({ y }) {
  if (y < 1500) return "south";
  return y < 4300 ? "mid" : y < 7600 ? "north" : "downtown";
}

/**
 * Where the rooms are, and which way they look. x, y: metres on the map. ground: the street there against Mandalay Bay's.
 * eye: metres above that street. bearing: the compass direction of the room's -Z axis (away from the camera); +X is 90 degrees clockwise of it.
 */
export const PLACES = {
  // Mandalay Bay, outdoors
  mandalay_beach: { x: -95, y: -133, ground: 4, eye: 2, bearing: 220 }, // On the sand by the water, as every guest sees it: across the wave pool to the wave wall, the convention centre behind it and the McCullough Range. In December the sun sets to the right of the middle. The gold tower stands behind you
  mandalay_place: { x: -100, y: 262, ground: 0, eye: 21, bearing: 0 }, // Over the roofs of the shops that bridge Mandalay Bay Road, halfway to Luxor: the pyramid fills the north, the W stands to the west, the Boulevard to the east
  beach_club: { x: -84, y: -186, ground: 2, eye: 2, bearing: 350 }, // Moorea, the beach club between the wave pool and its bungalows. Tower ahead to the right, W to the left, as the room has them
  cabana_row: { x: -20, y: -240, ground: 2, eye: 2, bearing: 10 }, // The cabanas and villas in the south-east corner of the gardens. Tower ahead to the left, the Tropicana corner beyond its east wing
  lazy_river: { x: -190, y: -205, ground: 4, eye: 2, bearing: 30 }, // Inside the lazy river's loop, west of the wave pool. Tower ahead
  rave_stage: { x: -85, y: -235, ground: 3, eye: 2, bearing: 35 }, // The foot of the beach stage, turned north-east: tower to the left, airport and Frenchman Mountain to the right
  strip_sidewalk: { x: 172, y: -38, ground: -2, eye: 2, bearing: 302 }, // The Boulevard's east pavement, just far enough south for the great sign to stand between the gold tower and Luxor's pyramid. The road crosses the view; the Strip itself stands at the right edge, up the road
  front_drive: { x: 80, y: 64, ground: -1, eye: 2, bearing: 90 }, // Out of the front doors: the Boulevard, the empty lots, the airport and the eastern hills. No Strip at all
  valet_garage: { x: -318, y: 222, ground: 4, eye: 2, bearing: 20 }, // The west valet, where the drive comes round the W. Ahead Luxor's pyramid over the back of the shops and CityCenter beside it, the W to the right, the garage behind you
  convention_center: { x: -118, y: -522, ground: 5, eye: 2, bearing: 180 }, // The convention centre's south doors: open sky, South Point and the McCullough Range
  ultra_arena: { x: -482, y: -100, ground: 7, eye: 2, bearing: 280 }, // The arena's west side: Allegiant Stadium across the freeway, Red Rock behind it
  sky_bridge: { x: 12, y: 246, ground: -1, eye: 9, bearing: 0 }, // Where the tram crosses Mandalay Bay Road. Pyramid to the left, Excalibur and New York-New York ahead, MGM Grand and the ballpark to the right
  // Mandalay Bay, windows
  guest_room: { x: -28, y: 141, ground: 0, eye: 82, bearing: 8 }, // 24th floor, the end of the north wing: straight up the Strip
  guest_room_pool: { x: -80, y: -14, ground: 1, eye: 82, bearing: 190 }, // The same floor on the garden side: wave pool below, convention centre, McCullough Range
  guest_corridor: { x: -90, y: 20, ground: 1, eye: 82, bearing: 350 }, // The window seat, inner side of the west wing: the W to the left, the pyramid and the Strip ahead, the north wing shuts off the right
  foundation_room: { x: -28, y: 141, ground: 0, eye: 140, bearing: 8 }, // Top floor, north end
  skyfall_lounge: { x: -236, y: 158, ground: 3, eye: 131, bearing: 17.8 }, // The lounge near the top of the W, the end of its east wing: the pyramid's point below, the Strip straight ahead, valley and mountains to the left
  delano_wing: { x: -245, y: 158, ground: 3, eye: 60, bearing: 10 }, // The W's east wing, half way up, north side. Mandalay Bay is to the right, as in the walk
  // Next door
  strip_luxor: { x: 168, y: 545, ground: -1, eye: 2, bearing: 225 }, // Before the Luxor's east tower, looking back south-west: Mandalay Bay left of the middle, where the walk's door leads, then the W, the pyramid and the tower at the right
  luxor_atrium: { x: 102, y: 305, ground: 0, eye: 2, bearing: 17 }, // Out of Luxor's doors by the Boulevard: the obelisk, Excalibur, the great signs, MGM Grand and the ballpark up the road
  strip_excalibur: { x: 178, y: 1020, ground: 0, eye: 2, bearing: 222 }, // The MGM Grand corner, across the Boulevard. Castle ahead, the pyramid's point and the gold tower to the left, where the walk's door to Luxor leads; from any nearer corner the castle hides the pyramid
  excalibur_courtyard: { x: -232, y: 664, ground: 2, eye: 2, bearing: 38 }, // West of the hotel, by the drive on the Reno Avenue side: the castle's cones between the two white towers, Luxor's dark steps to the south
  // Where the limousine stops: the resort from its kerb, and the view back out
  dest_mandalay_bay: { x: 172, y: -38, ground: -2, eye: 2, bearing: 302 }, // Across the Boulevard, as in strip_sidewalk: the gold tower with its name, and the great sign
  dest_mandalay_bay_out: { x: 172, y: -38, ground: -2, eye: 2, bearing: 354 }, // The Boulevard northward: the pyramid to the left, the lights of the Strip at the end of the road
  dest_luxor: { x: 122, y: 505, ground: -1, eye: 2, bearing: 252 }, // The drive off the Boulevard: the sphinx, the pyramid behind it, the W and the gold tower to the left
  dest_luxor_out: { x: 122, y: 505, ground: -1, eye: 2, bearing: 17 }, // Up the Boulevard: Excalibur, the ballpark, MGM Grand
  dest_excalibur: { x: 152, y: 905, ground: 0, eye: 2, bearing: 258 }, // Across the Boulevard: the castle between the two white hotel towers, its sign to the left
  dest_excalibur_out: { x: 178, y: 1020, ground: 0, eye: 2, bearing: 335 }, // New York-New York and MGM Grand face to face over the crossing
  dest_bellagio: { x: 112, y: 2330, ground: -5, eye: 2, bearing: 284 }, // The lake rail: Bellagio across the water, Caesars Palace to the right
  dest_bellagio_out: { x: -20, y: 2293, ground: -4, eye: 2, bearing: 85 }, // From the door over the lake: Eiffel Tower, Paris, Planet Hollywood
  dest_circa: { x: 2478, y: 8742, ground: -35, eye: 2, bearing: 19 }, // Main Street by the Plaza: Circa's black slab with its red lines between the golden Plaza and the downtown towers
  dest_circa_out: { x: 2492, y: 8815, ground: -36, eye: 2, bearing: 180 }, // Down Main Street with your back to Circa: the Golden Nugget to the left, City Hall, the beam of the pyramid far to the south
};

/** A viewpoint anywhere along the Boulevard, by northing; looks north unless told to look `back`. */
export function onBoulevard(y, back = false) {
  const { line } = ROADS[0]; let i = 0;
  while (i < line.length - 4 && line[i + 3] < y) i += 2;
  const [ax, ay, bx, by] = line.slice(i, i + 4), t = (y - ay) / (by - ay);
  const near = BUILDINGS.reduce((a, b) => (Math.abs(b.y - y) < Math.abs(a.y - y) ? b : a));
  return { x: ax + (bx - ax) * t, y, ground: near.ground, eye: 2, bearing: ((Math.atan2(bx - ax, by - ay) * 180) / Math.PI + (back ? 180 : 360)) % 360 };
}

/** How a building looks from a place: distance in metres, bearings of its left and right edge, the angles of its foot and top, all in degrees. */
export function sight(place, b) {
  const dx = b.x - place.x, dy = b.y - place.y, distance = Math.hypot(dx, dy), deg = 180 / Math.PI;
  const mid = Math.atan2(dx, dy) * deg;
  let left = 0, right = 0;
  for (let i = 0; i < b.outline.length; i += 2) {
    const off = ((Math.atan2(dx + b.outline[i], dy + b.outline[i + 1]) * deg - mid + 540) % 360) - 180;
    left = Math.min(left, off); right = Math.max(right, off);
  }
  const foot = b.ground - place.ground - place.eye - (distance * distance * 0.87) / 12742000;
  return { distance, bearing: (mid + 360) % 360, left: (mid + left + 360) % 360, right: (mid + right + 360) % 360, foot: Math.atan2(foot + (b.base ?? 0), distance) * deg, top: Math.atan2(foot + (b.mast ?? b.height), distance) * deg };
}
