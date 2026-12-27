from scripts.index_gate import normalize, pages


def test_key_variants():
    assert normalize("NAT", "– 0.152 to – 0.149") == "NAT -0.152 to -0.149"
    assert normalize("MSQ", "A, C, D or C, D") == "MSQ A;C;D OR C;D"
    assert normalize("MSQ", "A.B") is None
    assert normalize("NAT", "5 to 2") is None


def test_diagram_label_does_not_override_printed_numbers():
    text = "Q1\n" + "".join(f"\fQ.{n}\n" for n in range(1, 66))
    assert pages(text) == list(range(2, 67))
    assert pages(text.replace("Q.23", "")) is None
