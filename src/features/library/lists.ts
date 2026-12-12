import { listName, loadState, maxLists, storeState, type ReadingEntry, type ReadingList } from '../../utils/readingLibrary';

// List names and membership stay in local storage. Never copy them into the URL,
// event payloads or HTML markup.
export function setupLists(
  root: HTMLElement, render: () => void, message: HTMLElement,
  t: (zh: string, en: string) => string, unavailable: string,
) {
  const select = root.querySelector<HTMLSelectElement>('[data-collection]')!;
  const form = root.querySelector<HTMLFormElement>('[data-list-editor]')!;
  const nameInput = form.querySelector<HTMLInputElement>('[data-name]')!;
  const newList = root.querySelector<HTMLButtonElement>('[data-new]')!;
  const rename = root.querySelector<HTMLButtonElement>('[data-rename]')!;
  const remove = root.querySelector<HTMLButtonElement>('[data-delete]')!;
  let selected = '';
  let editing = '';
  let lists: ReadingList[] = [];

  function closeForm() {
    form.hidden = true;
    nameInput.value = '';
    select.focus();
  }

  function edit(name: string) {
    editing = name;
    nameInput.value = name;
    form.hidden = false;
    nameInput.focus();
    nameInput.select();
  }

  function refresh(next: ReadingList[], entries: ReadingEntry[]) {
    lists = next;
    const current = lists.find(list => list.name === selected);
    selected = current?.name ?? '';
    select.replaceChildren(new Option(t('全部文章', 'All articles'), ''), ...lists.map(list =>
      new Option(list.name + ' (' + list.paths.length + ')', list.name)));
    select.value = selected;
    rename.hidden = remove.hidden = !current;
    const paths = new Set(current?.paths);
    return current ? entries.filter(entry => paths.has(entry.path)) : entries;
  }

  select.addEventListener('change', () => {
    selected = select.value;
    closeForm();
    render();
  });
  newList.addEventListener('click', () => edit(''));
  rename.addEventListener('click', () => edit(selected));
  form.querySelector('[data-cancel]')!.addEventListener('click', closeForm);
  form.addEventListener('submit', event => {
    event.preventDefault();
    let name: string;
    try { name = listName(nameInput.value); }
    catch {
      message.textContent = t('請輸入 1 至 40 個字的清單名稱。', 'Enter a list name of 1 to 40 characters.');
      nameInput.focus();
      return;
    }
    try {
      const state = loadState();
      const current = state.activity.lists;
      if (current.some(list => list.name !== editing && list.name.toLowerCase() === name.toLowerCase())) {
        message.textContent = t('已有同名清單，請換一個名稱。', 'This list name is already in use.');
        nameInput.focus();
        return;
      }
      if (editing) {
        const target = current.find(list => list.name === editing);
        if (!target) throw new Error('List no longer exists');
        target.name = name;
      } else {
        if (current.length >= maxLists) {
          message.textContent = t('最多可建立 24 份清單。', 'You can create up to 24 lists.');
          return;
        }
        current.push({ name, paths: [] });
      }
      storeState(state);
      selected = editing ? name : '';
      closeForm();
      render();
      message.textContent = editing ? t('已重新命名。', 'List renamed.')
        : t('清單已建立。展開文章下方的「加入或移出清單」即可加入。', 'List created. Use “Organize in lists” under any article to add it.');
    } catch {
      message.textContent = unavailable;
    }
  });
  remove.addEventListener('click', () => {
    if (!selected || !window.confirm(t('刪除此清單？文章與閱讀紀錄會保留。', 'Delete this list? Your reading history will be kept.'))) return;
    try {
      const state = loadState();
      state.activity.lists = state.activity.lists.filter(list => list.name !== selected);
      storeState(state);
      selected = '';
      closeForm();
      render();
      message.textContent = t('已刪除清單。', 'List deleted.');
    } catch {
      message.textContent = unavailable;
    }
  });

  function choices(li: HTMLElement, path: string, titleId: string) {
    if (!lists.length) return;
    const group = li.querySelector<HTMLDetailsElement>('[data-membership]')!;
    group.hidden = false;
    group.querySelector('summary')!.setAttribute('aria-describedby', titleId);
    const options = group.querySelector('[data-choices]')!;
    // Build the checkboxes only on demand, not once for every list on every article.
    group.addEventListener('toggle', () => {
      if (!group.open || options.childElementCount) return;
      for (const list of lists) {
        const label = document.createElement('label');
        const box = document.createElement('input');
        box.type = 'checkbox';
        box.checked = list.paths.includes(path);
        label.append(box, document.createTextNode(list.name));
        options.append(label);
        box.addEventListener('change', () => {
          try {
            const state = loadState();
            const target = state.activity.lists.find(candidate => candidate.name === list.name);
            if (!target) throw new Error('List no longer exists');
            const members = new Set(target.paths);
            if (box.checked) members.add(path);
            else members.delete(path);
            target.paths = [...members];
            storeState(state);
            list.paths = target.paths;
            if (selected === list.name && !box.checked) {
              render();
              select.focus();
            } else {
              const option = [...select.options].find(o => o.value === list.name);
              if (option) option.text = list.name + ' (' + members.size + ')';
            }
          } catch {
            box.checked = !box.checked;
            message.textContent = unavailable;
          }
        });
      }
    });
  }

  return { refresh, choices, isFiltered: () => Boolean(selected) };
}
