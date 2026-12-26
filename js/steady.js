// Синус и косинус для видеочипа без больших чисел.
// Точность sin/cos по стандарту обещана только в пределах одного круга. На части телефонов (Mali, старые Adreno и PowerVR)
// при угле в тысячи радиан поворот перестаёт быть поворотом: лопасти, краны, ноги и флаги тянет и перекашивает.
// steady() приводит каждый угол к одному кругу. Любой новый шейдер с временем пропускать через неё (следит tests/shaders.mjs).
const HEAD='\n#ifndef STEADY\n#define STEADY\nfloat turnOf(float a){return mod(a+3.14159265,6.28318531)-3.14159265;}\nfloat steadySin(float a){return sin(turnOf(a));}\nfloat steadyCos(float a){return cos(turnOf(a));}\n#endif\n';
export const steady=code=>HEAD+code.replace(/\bsin\(/g,'steadySin(').replace(/\bcos\(/g,'steadyCos(');
// Время для шейдера: круг в 1000 оборотов, так что скорости с тремя знаками после запятой сходятся без рывка.
// Игра может висеть открытой сутками, и без этого движение становилось рваным.
export const wrap=t=>t%6283.185307;
