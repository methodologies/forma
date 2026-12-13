module lottery {
  var ticket: int
  var prizes: Set[int]

  action init = {
    nondet draw = 1.to(100).oneOf()
    all {
      ticket' = draw,
      prizes' = Set(0, 9007199254740993)
    }
  }

  action step = all { ticket' = ticket, prizes' = prizes }
  invariant unclaimed = ticket > 5
}
