import {firebaseConfig} from './config.js';
const base='https://www.gstatic.com/firebasejs/10.14.1/';
export async function connect(role){
if(!firebaseConfig.apiKey||Object.values(firebaseConfig).some(x=>x==='REPLACE_ME'))throw new Error('Облачное хранилище ещё не подключено. Сообщите преподавателю.');
const [app,auth,db]=await Promise.all([import(base+'firebase-app.js'),import(base+'firebase-auth.js'),import(base+'firebase-firestore.js')]);
const instance=app.getApps().find(x=>x.name===role)||app.initializeApp(firebaseConfig,role);
return {a:auth.getAuth(instance),d:db.getFirestore(instance),auth,db};
}
let client;
export async function sendResult(record){
if(!client)client=connect('student').catch(e=>{client=null;throw e});
const {a,d,auth,db}=await client;await a.authStateReady();
if(!a.currentUser)await auth.signInAnonymously(a);
if(!a.currentUser.isAnonymous)throw new Error('Откройте тест в отдельном окне.');
const ref=db.doc(d,'results',record.attemptId),data={...record,uid:a.currentUser.uid,completedAt:db.serverTimestamp()};
try{await db.setDoc(ref,data)}catch(e){const p=await db.getDocFromServer(ref).catch(()=>null);if(!p?.exists()||p.data().uid!==a.currentUser.uid||p.data().testId!==record.testId||p.data().score!==record.score)throw e}return true;
}