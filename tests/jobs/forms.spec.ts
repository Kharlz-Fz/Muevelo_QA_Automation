import { test } from '@playwright/test';
import { newFormCar, newFormIf, newFormRefer } from './forms'; 

test('Formulario Muevelo Conductor', async ({ page }) => {
  await newFormCar(page, 1, 1, 24);
});

test('Formulario Muevelo Comerciante', async ({ page }) => {
  await newFormCar(page, 2, 2, 36);
});

test('Formulario Muevelo MicroEmpresario', async ({ page }) => {
  await newFormCar(page, 3, 3, 48);
});

test('Formulario Muevelo Movilidad Propia', async ({ page }) => {
  await newFormCar(page, 1, 4, 60);
});

test('Formulario Muevelo Requisitos Base', async ({ page }) => {
  await newFormIf(page, 2, 8, true, 4, false);
});

// Modulo deshabilitado temporalmente por ajustes
// test('Formulario Muevelo Referido', async ({ page }) => {
//   await newFormRefer(page);
// });