// 物質のデータ
export const M={EMPTY:0,SAND:1,WET:2,WATER:3,FIRE:4,SEED:5,GUN:6,WETGUN:7,ICE:8,OIL:9,LAVA:10,IRON:11,STONE:12,OBSID:13,
GLASS:14,MGLASS:15,GDUST:16,STEAM:17,CLOUD:18,SMOKE:19,PLANT:20,WOOD:21,FLOWER:22,CHAR:23,ASH:24,RUST:25,MIRON:26,
SALT:27,SALTW:28,SOAP:29,ACID:30,SLIME:31,SNOW:32,DIAMOND:33,STAR:34,GOLD:35,HYDRO:36,FW:37,CONC:38,TITLE:39,WALL:63};
// 種類 0空 1固定 2粉 3液体 4気体 5重い固まり(まっすぐ落ちる)
export const KIND=new Uint8Array(64),DENS=new Uint8Array(64),FLAM=new Float32Array(64),COND=new Uint8Array(64);
// [id, 種類, 重さ, 色A, 色B, 光(0-255), きらめき(0-255)]
export const TABLE=[
[0,0,0,'000000','000000',0,0],
[1,2,60,'f2cd7c','c58d42',0,40],
[2,2,62,'9a6f3e','74502b',0,10],
[3,3,30,'3f9df2','2f86e6',0,0],
[4,4,2,'ffb040','ff6a10',255,0],
[5,2,45,'b98a4c','7c5a2c',0,0],
[6,2,55,'5c5a66','36343f',0,30],
[7,2,56,'36384a','24252f',0,0],
[8,2,22,'d6f3ff','8fcdf0',0,120],
[9,3,22,'eab23c','cf8f1f',0,0],
[10,3,90,'ffb02a','ff4a08',255,0],
[11,1,99,'aab4c2','7f8a9b',0,25],
[12,5,75,'6f6a70','4a464e',0,8],
[13,5,78,'3a3048','17121f',0,110],
[14,5,65,'bfe9e4','8fcfd0',0,90],
[15,3,68,'ffd27a','ff8a30',220,0],
[16,2,58,'dffcf6','8fd8dc',0,255],
[17,4,4,'e8f0f8','cfdbe8',0,0],
[18,4,3,'e6ebf5','b9c4d8',0,0],
[19,4,5,'56535c','3a383f',0,0],
[20,1,50,'7ed04a','3f9a35',0,0],
[21,1,50,'8d5c36','65401f',0,0],
[22,1,50,'ffffff','ffffff',18,0],
[23,2,48,'3b3638','1f1c1e',0,20],
[24,2,40,'c9c5c0','96918d',0,0],
[25,2,64,'c25a24','8a3a16',0,20],
[26,3,95,'fff0b0','ffa030',255,0],
[27,2,52,'ffffff','dfe6f0',0,140],
[28,3,33,'35b6c4','2a9fb4',0,0],
[29,3,28,'e7b6f0','cf98e6',0,0],
[30,3,36,'c8f53a','9fdc1c',70,0],
[31,3,40,'5fe08a','36c274',40,0],
[32,2,15,'ffffff','dcecff',0,90],
[33,2,85,'e4fbff','86dcff',50,255],
[34,2,10,'ffffff','ffffff',200,255],
[35,1,99,'ffd84a','d99a18',0,150],
[36,4,1,'a8d8ff','88b8f0',10,0],
[37,2,54,'ffffff','ffffff',30,160],
[38,5,72,'b7b2a8','98938a',0,0],
[39,1,99,'ffe09a','ffb84a',150,90],
[63,1,255,'0a0c18','0a0c18',0,0]];
for(const r of TABLE){KIND[r[0]]=r[1];DENS[r[0]]=r[2]}
const F=(id,p)=>FLAM[id]=p;
F(M.SEED,.05);F(M.GUN,.9);F(M.OIL,.12);F(M.PLANT,.06);F(M.WOOD,.03);F(M.FLOWER,.09);F(M.CHAR,.004);F(M.HYDRO,1);F(M.FW,.5);F(M.SLIME,.004);
for(const k of ['WATER','SALTW','IRON','GOLD','MIRON','ACID','SOAP'])COND[M[k]]=1;
// ボタンに並ぶ材料
export const BASIC=[['SAND','すな'],['WATER','みず'],['FIRE','ひ'],['SEED','たね'],['ICE','こおり'],['OIL','あぶら'],['GUN','かやく'],['LAVA','ようがん'],['IRON','てつ'],['ERASE','けす']];
export const EXTRA=[['CHAR','すみ','sumi'],['ASH','はい','hai'],['SNOW','ゆき','yuki'],['SOAP','せっけん','sekken'],['BOLT','かみなり','kaminari'],['ACID','さん','san'],['SALT','しお','shio'],['FW','はなび','hanabi'],['SLIME','スライム','slime'],['STAR','ほしのこな','hoshi']];
