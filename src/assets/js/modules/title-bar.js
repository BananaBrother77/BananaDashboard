// Add logic to the custom title bar buttons

import { api } from '../api';

const titleBarEls = {
  minizeWindowBtn: document.getElementById('minizeWindowBtn'),
  maximizeWindowBtn: document.getElementById('maximizeWindowBtn'),
  closeWindowBtn: document.getElementById('closeWindowBtn'),
};

Object.values(titleBarEls).forEach((element) => {
  element.addEventListener('click', () => {
    console.log(element);

    const action = element.dataset.action;

    api[action]();
  });
});
