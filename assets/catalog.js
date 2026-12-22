export const tests=[
  {
    "id": "121-1",
    "topic": "1.2.1",
    "lpr": 1,
    "title": "Создание и наполнение учебного сайта",
    "url": "tests/121-1.html",
    "kind": "lpr",
    "maxScore": 30,
    "questionCount": 30
  },
  {
    "id": "121-2",
    "topic": "1.2.1",
    "lpr": 2,
    "title": "Расширенное форматирование материалов и гиперссылки",
    "url": "tests/121-2.html",
    "kind": "lpr",
    "maxScore": 30,
    "questionCount": 30
  },
  {
    "id": "121-3",
    "topic": "1.2.1",
    "lpr": 3,
    "title": "Новостные публикации, блог категории и многостраничные материалы",
    "url": "tests/121-3.html",
    "kind": "lpr",
    "maxScore": 30,
    "questionCount": 30
  },
  {
    "id": "121-4",
    "topic": "1.2.1",
    "lpr": 4,
    "title": "Теги, дополнительные поля и динамические модули сайта",
    "url": "tests/121-4.html",
    "kind": "lpr",
    "maxScore": 30,
    "questionCount": 30
  },
  {
    "id": "121-t1",
    "topic": "1.2.1",
    "kind": "theory",
    "lesson": 1,
    "title": "Цель веб-публикации, целевая аудитория, контент-план и подготовка текста",
    "url": "theory1.html",
    "maxScore": 100,
    "questionCount": 18
  },
  {
    "id": "121-t2",
    "topic": "1.2.1",
    "kind": "theory",
    "lesson": 2,
    "title": "Структура веб-материала, единый стиль и проверка перед публикацией",
    "url": "theory2.html",
    "maxScore": 100,
    "questionCount": 18
  },
  {
    "id": "122-t1",
    "topic": "1.2.2",
    "kind": "theory",
    "lesson": 1,
    "title": "Техническая подготовка сайта к публикации материалов",
    "url": "tests/122-t1.html",
    "maxScore": 100,
    "questionCount": 25
  },
  {
    "id": "122-1",
    "topic": "1.2.2",
    "kind": "lpr",
    "lpr": 1,
    "title": "Файловая структура, папки ресурсов и адреса",
    "url": "tests/122-1.html",
    "maxScore": 30,
    "questionCount": 30
  },
  {
    "id": "122-2",
    "topic": "1.2.2",
    "kind": "lpr",
    "lpr": 2,
    "title": "Размещение файлов, хостинг и подготовка к переносу",
    "url": "tests/122-2.html",
    "maxScore": 30,
    "questionCount": 30
  },
  {
    "id": "123-t1",
    "topic": "1.2.3",
    "kind": "theory",
    "lesson": 1,
    "title": "Подготовка изображений, документов и мультимедиа",
    "url": "tests/123-t1.html",
    "maxScore": 100,
    "questionCount": 18
  },
  {
    "id": "123-1",
    "topic": "1.2.3",
    "kind": "lpr",
    "lpr": 1,
    "title": "Подготовка изображений и документов для сайта",
    "url": "tests/123-1.html",
    "maxScore": 30,
    "questionCount": 30
  },
  {
    "id": "123-2",
    "topic": "1.2.3",
    "kind": "lpr",
    "lpr": 2,
    "title": "Публикация доступных аудио- и видеоматериалов",
    "url": "tests/123-2.html",
    "maxScore": 30,
    "questionCount": 30
  },
  {
    "id": "131-t1",
    "topic": "1.3.1",
    "kind": "theory",
    "lesson": 1,
    "title": "Маркированные списки: назначение и структура HTML",
    "url": "tests/131-t1.html",
    "maxScore": 100,
    "questionCount": 18
  },
  {
    "id": "131-t2",
    "topic": "1.3.1",
    "kind": "theory",
    "lesson": 2,
    "title": "Нумерованные списки: порядок, проверка и интеграция",
    "url": "tests/131-t2.html",
    "maxScore": 100,
    "questionCount": 18
  },
  {
    "id": "131-1",
    "topic": "1.3.1",
    "kind": "lpr",
    "lpr": 1,
    "title": "Маркированные списки в материале Joomla и HTML-файле",
    "url": "tests/131-1.html",
    "maxScore": 30,
    "questionCount": 30
  },
  {
    "id": "131-2",
    "topic": "1.3.1",
    "kind": "lpr",
    "lpr": 2,
    "title": "Нумерованные списки и пошаговые алгоритмы",
    "url": "tests/131-2.html",
    "maxScore": 30,
    "questionCount": 30
  },
  {
    "id": "131-3",
    "topic": "1.3.1",
    "kind": "lpr",
    "lpr": 3,
    "title": "Комбинирование ul и ol в учебной памятке",
    "url": "tests/131-3.html",
    "maxScore": 30,
    "questionCount": 30
  },
  {
    "id": "131-4",
    "topic": "1.3.1",
    "kind": "lpr",
    "lpr": 4,
    "title": "Аудит HTML-списков и интеграция страниц в сайт",
    "url": "tests/131-4.html",
    "maxScore": 30,
    "questionCount": 30
  }
];
export const testLabel=t=>t.topic+' · '+(t.kind==='theory'?'Теория №'+t.lesson:'ЛПР №'+t.lpr)+' — '+t.title;
export const maxScoreFor=id=>tests.find(t=>t.id===id)?.maxScore??30;
export const isTheory=id=>tests.some(t=>t.id===id&&t.kind==='theory');

