/* Text lookup. The English string is the key; lang/*.js holds the other languages.
   t('text') looks up a plain string. T`text ${a}` looks up 'text {0}' and then fills in the values. */
let LANG='en';const DICT={};
const t=s=>LANG!=='en'&&DICT[LANG]&&DICT[LANG][s]||s;
const tr=t;
const T=(s,...v)=>t(s.reduce((a,q,i)=>a+'{'+(i-1)+'}'+q)).replace(/\{(\d+)\}/g,(m,i)=>v[i]);
