export const cards = {
  Java: {
    set: ["HashSet.add / contains", "add(element) 加入元素并报告是否新增。contains(element) 返回是否包含它。", "import java.util.HashSet;\n\nHashSet<Integer> values = new HashSet<>();\nvalues.add(8);\nboolean exists = values.contains(8);"],
    map: ["HashMap.put / get", "put(key, value) 写入记录。get(key) 取值，本例找不到时返回 null。", "import java.util.HashMap;\n\nHashMap<String, Integer> scores = new HashMap<>();\nscores.put(\"Ada\", 9);\nInteger score = scores.get(\"Ada\");"],
    sort: ["Arrays.sort / String.toCharArray", "toCharArray() 返回字符数组。sort(array) 原地排序，没有返回值。", "import java.util.Arrays;\n\nchar[] letters = \"cab\".toCharArray();\nArrays.sort(letters);\nString sorted = new String(letters);"]
  },
  Python: {
    set: ["set.add / in", "add(value) 加入元素，返回 None。in 查询是否存在。内置集合，无需导入。", "values = set()\nvalues.add(8)\nexists = 8 in values"],
    map: ["dict[key] / dict.get", "通过键赋值。get(key) 默认在键不存在时返回 None。内置字典，无需导入。", "scores = {}\nscores[\"Ada\"] = 9\nscore = scores.get(\"Ada\")"],
    sort: ["sorted / str.join", "sorted(iterable) 返回新列表。join(iterable) 拼接成字符串，无需导入。", "letters = sorted(\"cab\")\nkey = \"\".join(letters)"]
  },
  JavaScript: {
    set: ["Set.add / has", "add(value) 加入元素并返回集合本身。has(value) 返回布尔值，无需导入。", "const values = new Set();\nvalues.add(8);\nconst exists = values.has(8);"],
    map: ["Map.set / get", "set(key, value) 写入并返回 Map。get(key) 找不到时返回 undefined，无需导入。", "const scores = new Map();\nscores.set('Ada', 9);\nconst score = scores.get('Ada');"],
    sort: ["Array.sort / join", "sort() 对字符数组原地排序并返回数组。join('') 拼回字符串，无需导入。", "const letters = [...'cab'];\nletters.sort();\nconst key = letters.join('');"]
  },
  TypeScript: {
    set: ["Set<number>.add / has", "add(value) 加入元素并返回集合本身。has(value) 返回布尔值，无需导入。", "const values = new Set<number>();\nvalues.add(8);\nconst exists = values.has(8);"],
    map: ["Map.set / get", "set(key, value) 写入记录。get(key) 的结果可能为 undefined，无需导入。", "const scores = new Map<string, number>();\nscores.set('Ada', 9);\nconst score = scores.get('Ada');"],
    sort: ["Array.sort / join", "sort() 原地排序并返回数组。join('') 拼回字符串，无需导入。", "const letters: string[] = [...'cab'];\nletters.sort();\nconst key = letters.join('');"]
  },
  "C++": {
    set: ["unordered_set::insert / count", "insert(value) 加入元素。count(value) 对集合返回 0 或 1。", "#include <unordered_set>\n\nstd::unordered_set<int> values;\nvalues.insert(8);\nbool exists = values.count(8) != 0;"],
    map: ["unordered_map::find", "通过键赋值。find(key) 返回迭代器；等于 end() 表示没找到。", "#include <unordered_map>\n#include <string>\n\nstd::unordered_map<std::string, int> scores;\nscores[\"Ada\"] = 9;\nauto found = scores.find(\"Ada\");"],
    sort: ["std::sort", "sort(begin, end) 排序左闭右开范围，无返回值。", "#include <algorithm>\n#include <string>\n\nstd::string word = \"cab\";\nstd::sort(word.begin(), word.end());"]
  },
  Go: {
    set: ["map[int]struct{} / comma-ok", "用 map 的键表示集合元素。读取时第二个返回值表示键是否存在，无需导包。", "values := make(map[int]struct{})\nvalues[8] = struct{}{}\n_, exists := values[8]"],
    map: ["map[key] / comma-ok", "通过键赋值。用第二个返回值区分键不存在与值刚好是零值，无需导包。", "scores := make(map[string]int)\nscores[\"Ada\"] = 9\nscore, found := scores[\"Ada\"]"],
    sort: ["slices.Sort", "传入切片并原地排序。下面的例子用于小写英文字母。", "import \"slices\"\n\nletters := []byte(\"cab\")\nslices.Sort(letters)\nkey := string(letters)"]
  }
};
