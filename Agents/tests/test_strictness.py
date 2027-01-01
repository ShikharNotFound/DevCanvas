from developer_agent import static_checks


def severities(code):
    return [i.severity for i in static_checks("src/a.ts", code)]


def test_todo_comment_blocks():
    assert "block" in severities("// TODO: finish\nexport const a = 1;\n")


def test_todo_list_comment_is_fine():
    assert "block" not in severities("// Todo list state\nexport const a = 1;\n")
