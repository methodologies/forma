module refunds {
  var paid: int
  action init = paid' = 0
  action step = paid' = paid + 1

  invariant atMostOnce: bool = paid <= 1
  val nonnegative: bool = paid >= 0
}
