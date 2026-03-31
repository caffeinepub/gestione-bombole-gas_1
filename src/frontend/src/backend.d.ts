import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;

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

export interface backendInterface {
    aggiungiNuovaBombola(b: Bombola): Promise<boolean>;
    getBombole(): Promise<Bombola[]>;
    getBombola(codice: string): Promise<Option<Bombola>>;
    esisteBombola(codice: string): Promise<boolean>;
    registraUtilizzo(codice: string, u: Utilizzo): Promise<boolean>;
    generaReport(codice: string): Promise<Option<string>>;
    deleteBombola(codice: string): Promise<boolean>;
    assegnaBombola(codice: string, tecnico: string): Promise<boolean>;
    resaBombola(codice: string): Promise<boolean>;
    esportaBombole(): Promise<[string, Bombola][]>;
    importaBombole(dati: [string, Bombola][]): Promise<boolean>;
}
