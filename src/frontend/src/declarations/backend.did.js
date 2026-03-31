/* eslint-disable */

// @ts-nocheck

import { IDL } from '@icp-sdk/core/candid';

const Utilizzo = IDL.Record({
  data: IDL.Text,
  luogo: IDL.Text,
  attrezzatura: IDL.Text,
  quantitaUsata: IDL.Float64,
  tecnico: IDL.Text,
});

const Bombola = IDL.Record({
  codice: IDL.Text,
  produttore: IDL.Text,
  tara: IDL.Float64,
  gasTotale: IDL.Float64,
  gasResiduo: IDL.Float64,
  tipoGas: IDL.Text,
  assegnazione: IDL.Text,
  storicoUtilizzi: IDL.Vec(Utilizzo),
});

export const idlService = IDL.Service({
  aggiungiNuovaBombola: IDL.Func([Bombola], [IDL.Bool], []),
  getBombole: IDL.Func([], [IDL.Vec(Bombola)], ['query']),
  getBombola: IDL.Func([IDL.Text], [IDL.Opt(Bombola)], ['query']),
  esisteBombola: IDL.Func([IDL.Text], [IDL.Bool], ['query']),
  registraUtilizzo: IDL.Func([IDL.Text, Utilizzo], [IDL.Bool], []),
  generaReport: IDL.Func([IDL.Text], [IDL.Opt(IDL.Text)], ['query']),
  deleteBombola: IDL.Func([IDL.Text], [IDL.Bool], []),
  assegnaBombola: IDL.Func([IDL.Text, IDL.Text], [IDL.Bool], []),
  resaBombola: IDL.Func([IDL.Text], [IDL.Bool], []),
  esportaBombole: IDL.Func([], [IDL.Vec(IDL.Tuple(IDL.Text, Bombola))], ['query']),
  importaBombole: IDL.Func([IDL.Vec(IDL.Tuple(IDL.Text, Bombola))], [IDL.Bool], []),
});

export const idlInitArgs = [];

export const idlFactory = ({ IDL }) => {
  const Utilizzo = IDL.Record({
    data: IDL.Text,
    luogo: IDL.Text,
    attrezzatura: IDL.Text,
    quantitaUsata: IDL.Float64,
    tecnico: IDL.Text,
  });
  const Bombola = IDL.Record({
    codice: IDL.Text,
    produttore: IDL.Text,
    tara: IDL.Float64,
    gasTotale: IDL.Float64,
    gasResiduo: IDL.Float64,
    tipoGas: IDL.Text,
    assegnazione: IDL.Text,
    storicoUtilizzi: IDL.Vec(Utilizzo),
  });
  return IDL.Service({
    aggiungiNuovaBombola: IDL.Func([Bombola], [IDL.Bool], []),
    getBombole: IDL.Func([], [IDL.Vec(Bombola)], ['query']),
    getBombola: IDL.Func([IDL.Text], [IDL.Opt(Bombola)], ['query']),
    esisteBombola: IDL.Func([IDL.Text], [IDL.Bool], ['query']),
    registraUtilizzo: IDL.Func([IDL.Text, Utilizzo], [IDL.Bool], []),
    generaReport: IDL.Func([IDL.Text], [IDL.Opt(IDL.Text)], ['query']),
    deleteBombola: IDL.Func([IDL.Text], [IDL.Bool], []),
    assegnaBombola: IDL.Func([IDL.Text, IDL.Text], [IDL.Bool], []),
    resaBombola: IDL.Func([IDL.Text], [IDL.Bool], []),
    esportaBombole: IDL.Func([], [IDL.Vec(IDL.Tuple(IDL.Text, Bombola))], ['query']),
    importaBombole: IDL.Func([IDL.Vec(IDL.Tuple(IDL.Text, Bombola))], [IDL.Bool], []),
  });
};

export const init = ({ IDL }) => { return []; };
