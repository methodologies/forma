Property ==
  /\ [](/\ \A p \in Receipts:
            IF db.receiptShipment[p] = 0 THEN db.receiptAmount[p] = 0
            ELSE /\ db.receiptShipment[p] \in db.issued
                 /\ db.receiptAmount[p] > 0
       /\ \A s \in Shipments:
            /\ db.balance[s] >= 0
            /\ IF s \in db.issued
               THEN db.balance[s] = db.invoiceOriginal[s] - Paid(s)
               ELSE db.balance[s] = 0)
  /\ [][
       (* A refusal has no commit. A clean observation has already checked
          the submitted fields, the exact effect and the other references.
          For a retained command, judge this claim from its original input.
          A replay still succeeds after settlement, even at zero balance. *)
       /\ IF observation'.failed = {} THEN TRUE
          ELSE LET n == observation'.raw
                   p == CmdId(n)
                   s == CmdA(n)
                   a == CmdB(n)
               IN IF CmdKind(n) # 10
                  THEN /\ db'.receiptShipment = db.receiptShipment
                       /\ db'.receiptAmount = db.receiptAmount
                  ELSE /\ p \in Receipts /\ s \in db.issued /\ a > 0
                       /\ IF db.receiptShipment[p] # 0
                          THEN /\ db.receiptShipment[p] = s /\ db.receiptAmount[p] = a
                               /\ db' = db
                          ELSE LET c == db.invoiceCustomer[s]
                               IN /\ a <= db.balance[s] /\ c \in Customers
                                  /\ db'.receiptShipment = [db.receiptShipment EXCEPT ![p] = s]
                                  /\ db'.receiptAmount = [db.receiptAmount EXCEPT ![p] = a]
                                  /\ db'.balance = [db.balance EXCEPT ![s] = @ - a]
                                  /\ db'.exposure = [db.exposure EXCEPT ![c] = @ - a]
       /\ \A p \in Receipts:
            IF db.receiptShipment[p] # 0
            THEN /\ db'.receiptShipment[p] = db.receiptShipment[p]
                 /\ db'.receiptAmount[p] = db.receiptAmount[p]
            ELSE IF db'.receiptShipment[p] # 0
                 THEN LET s == db'.receiptShipment[p]
                          a == db'.receiptAmount[p]
                      IN /\ s \in db.issued
                         /\ a > 0 /\ a <= db.balance[s]
                         /\ db'.balance[s] = db.balance[s] - a
                         /\ db.invoiceCustomer[s] \in Customers
                         /\ db'.exposure[db.invoiceCustomer[s]] = db.exposure[db.invoiceCustomer[s]] - a
                 ELSE TRUE
       /\ \A s \in db.issued:
            db'.balance[s] = db.balance[s] -
              SumOn({p \in Receipts: db.receiptShipment[p] = 0 /\ db'.receiptShipment[p] = s}, db'.receiptAmount)
       /\ (db'.confirmed = db.confirmed /\ db'.orderPhase = db.orderPhase /\ db'.issued = db.issued)
          => (\A c \in Customers:
               db'.exposure[c] = db.exposure[c] -
                 SumOn({p \in Receipts: db.receiptShipment[p] = 0 /\
                   (IF db'.receiptShipment[p] = 0 THEN FALSE
                    ELSE db'.invoiceCustomer[db'.receiptShipment[p]] = c)}, db'.receiptAmount))
     ]_vars
