import Array "mo:core/Array";
import Text "mo:core/Text";

// Gestione Bombole Gas - backend v2
actor {

  type Utilizzo = {
    data: Text;
    luogo: Text;
    attrezzatura: Text;
    quantitaUsata: Float;
    tecnico: Text;
  };

  type Bombola = {
    codice: Text;
    produttore: Text;
    tara: Float;
    gasTotale: Float;
    gasResiduo: Float;
    tipoGas: Text;
    assegnazione: Text;
    storicoUtilizzi: [Utilizzo];
  };

  stable var bomboleStable : [(Text, Bombola)] = [];

  func trovaBombola(codice : Text) : ?Nat {
    var i : Nat = 0;
    for ((k, _) in bomboleStable.vals()) {
      if (k == codice) { return ?i };
      i += 1;
    };
    null;
  };

  func appendBombola(b : Bombola) {
    let oldSize = bomboleStable.size();
    bomboleStable := Array.tabulate<(Text, Bombola)>(oldSize + 1, func(i) {
      if (i < oldSize) { bomboleStable[i] } else { (b.codice, b) }
    });
  };

  func sostituisci(idx : Nat, b : Bombola) {
    bomboleStable := Array.tabulate<(Text, Bombola)>(bomboleStable.size(), func(i) {
      if (i == idx) { (b.codice, b) } else { bomboleStable[i] }
    });
  };

  func rimuovi(idx : Nat) {
    let oldSize = bomboleStable.size();
    bomboleStable := Array.tabulate<(Text, Bombola)>(oldSize - 1, func(i) {
      if (i < idx) { bomboleStable[i] } else { bomboleStable[i + 1] }
    });
  };

  func appendUtilizzo(storico : [Utilizzo], u : Utilizzo) : [Utilizzo] {
    let oldSize = storico.size();
    Array.tabulate<Utilizzo>(oldSize + 1, func(i) {
      if (i < oldSize) { storico[i] } else { u }
    });
  };

  public func aggiungiNuovaBombola(b : Bombola) : async Bool {
    switch (trovaBombola(b.codice)) {
      case (?_) { false };
      case null {
        appendBombola(b);
        true;
      };
    };
  };

  public query func getBombole() : async [Bombola] {
    let arr = bomboleStable.map(func((_, b) : (Text, Bombola)) : Bombola { b });
    arr.sort(func(a, b) { Text.compare(a.codice, b.codice) });
  };

  public query func getBombola(codice : Text) : async ?Bombola {
    switch (trovaBombola(codice)) {
      case null { null };
      case (?idx) { ?(bomboleStable[idx].1) };
    };
  };

  public query func esisteBombola(codice : Text) : async Bool {
    switch (trovaBombola(codice)) {
      case null { false };
      case (?_) { true };
    };
  };

  public func registraUtilizzo(codice : Text, u : Utilizzo) : async Bool {
    switch (trovaBombola(codice)) {
      case null { false };
      case (?idx) {
        let b = bomboleStable[idx].1;
        let nuovoStorico = appendUtilizzo(b.storicoUtilizzi, u);
        let raw = b.gasResiduo - u.quantitaUsata;
        let gasResiduo = if (raw < 0.0) { 0.0 } else { raw };
        sostituisci(idx, {
          codice = b.codice;
          produttore = b.produttore;
          tara = b.tara;
          gasTotale = b.gasTotale;
          gasResiduo = gasResiduo;
          tipoGas = b.tipoGas;
          assegnazione = b.assegnazione;
          storicoUtilizzi = nuovoStorico;
        });
        true;
      };
    };
  };

  public query func generaReport(codice : Text) : async ?Text {
    switch (trovaBombola(codice)) {
      case null { null };
      case (?idx) {
        let b = bomboleStable[idx].1;
        var r = "REPORT BOMBOLA: " # b.codice # "\n";
        r #= "Produttore: " # b.produttore # "\n";
        r #= "Tipo gas: " # b.tipoGas # "\n";
        r #= "Tara: " # b.tara.toText() # " kg\n";
        r #= "Gas totale: " # b.gasTotale.toText() # " kg\n";
        r #= "Gas residuo: " # b.gasResiduo.toText() # " kg\n";
        r #= "Assegnazione: " # b.assegnazione # "\n\nSTORICO UTILIZZI:\n";
        for (u in b.storicoUtilizzi.vals()) {
          r #= "- Data: " # u.data # " | Luogo: " # u.luogo
            # " | Attrezzatura: " # u.attrezzatura
            # " | Quantita: " # u.quantitaUsata.toText()
            # " kg | Tecnico: " # u.tecnico # "\n";
        };
        ?r;
      };
    };
  };

  public func deleteBombola(codice : Text) : async Bool {
    switch (trovaBombola(codice)) {
      case null { false };
      case (?idx) { rimuovi(idx); true };
    };
  };

  public func assegnaBombola(codice : Text, tecnico : Text) : async Bool {
    switch (trovaBombola(codice)) {
      case null { false };
      case (?idx) {
        let b = bomboleStable[idx].1;
        sostituisci(idx, {
          codice = b.codice;
          produttore = b.produttore;
          tara = b.tara;
          gasTotale = b.gasTotale;
          gasResiduo = b.gasResiduo;
          tipoGas = b.tipoGas;
          assegnazione = tecnico;
          storicoUtilizzi = b.storicoUtilizzi;
        });
        true;
      };
    };
  };

  public func resaBombola(codice : Text) : async Bool {
    switch (trovaBombola(codice)) {
      case null { false };
      case (?idx) {
        let b = bomboleStable[idx].1;
        sostituisci(idx, {
          codice = b.codice;
          produttore = b.produttore;
          tara = b.tara;
          gasTotale = b.gasTotale;
          gasResiduo = b.gasResiduo;
          tipoGas = b.tipoGas;
          assegnazione = "Magazzino";
          storicoUtilizzi = b.storicoUtilizzi;
        });
        true;
      };
    };
  };

  public query func esportaBombole() : async [(Text, Bombola)] {
    bomboleStable;
  };

  public func importaBombole(dati : [(Text, Bombola)]) : async Bool {
    bomboleStable := dati;
    true;
  };

};
