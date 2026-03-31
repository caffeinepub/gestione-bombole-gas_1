// Local type definitions matching the Motoko backend data model

export interface Utilizzo {
  data: string;
  luogo: string;
  attrezzatura: string;
  quantitaUsata: number;
  tecnico: string;
}

export interface Bombola {
  codice: string;
  produttore: string;
  tara: number;
  gasTotale: number;
  gasResiduo: number;
  tipoGas: string;
  assegnazione: string;
  storicoUtilizzi: Utilizzo[];
}
