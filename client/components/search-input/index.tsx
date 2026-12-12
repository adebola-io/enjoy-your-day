import { Input } from '#/components/input';
import SearchIcon from '#/components/icons/search';
import { Cell, For, If, onConnected, type SourceCell } from 'retend';
import type { JSX } from 'retend/jsx-runtime';
import classes from './search-input.module.css';

export type AutoCompleteGetter<T> = (value: string) => Promise<T[]>;

export type SearchInputProps<T> = Omit<
  JSX.IntrinsicElements['form'],
  'ref' | 'placeholder'
> & {
  ref?: SourceCell<HTMLFormElement | null>;
  placeholder?: JSX.ValueOrCell<string>;
  containerClasses?: JSX.ValueOrCell<string>;
  autoCompleteClasses?: JSX.ValueOrCell<string>;
  autoCompleteGetter: AutoCompleteGetter<T>;
  AutoCompleteTemplate: (props: {
    item: T;
    onSelect: (item: T) => void;
  }) => JSX.Template;
  itemKey: (item: T) => string;
  onDismiss?: () => void;
  onAutoCompleteSelect?: (value: T) => void;
  focused?: boolean;
};

export function SearchInput<T>(props: SearchInputProps<T>) {
  const {
    placeholder,
    focused,
    autoCompleteGetter,
    AutoCompleteTemplate,
    containerClasses,
    autoCompleteClasses,
    itemKey,
    onDismiss,
    onAutoCompleteSelect,
    ref = Cell.source<HTMLFormElement | null>(null),
    class: className,
    ...rest
  } = props;
  const searchValue = Cell.source('');
  const inputRef = Cell.source<HTMLInputElement | null>(null);

  // A newer query supersedes an older one even if the older one answers
  // later, so the list always matches what is in the field.
  const options = Cell.derivedAsync(async (get) => {
    return autoCompleteGetter(get(searchValue));
  });
  const hasCompletion = Cell.derivedAsync(async (get) => {
    return ((await get(options)) ?? []).length > 0;
  });
  const total = Cell.derivedAsync(async (get) => {
    return String(((await get(options)) ?? []).length);
  });
  const ulStyles = { '--total': total };

  const handleBlur = (event: FocusEvent) => {
    const relatedTarget = event.relatedTarget;
    const isWithinForm =
      relatedTarget instanceof Node && ref.peek()?.contains(relatedTarget);
    if (!isWithinForm) onDismiss?.();
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape') onDismiss?.();
  };

  const handleSelect = (item: T) => onAutoCompleteSelect?.(item);

  onConnected(inputRef, (input) => {
    if (focused) input.focus();
  });

  return (
    <form
      {...rest}
      ref={ref}
      class={[classes.searchContainer, className]}
      onKeyDown={handleKeyDown}
    >
      <div class={[classes.searchInputContainer, containerClasses]}>
        <SearchIcon class={classes.searchIcon} />
        <Input
          ref={inputRef}
          type="search"
          placeholder={placeholder}
          model={searchValue}
          class={classes.searchBar}
          onBlur={handleBlur}
        />
      </div>
      {If(hasCompletion, () => (
        <ul
          tabIndex={-1}
          class={[classes.autoCompleteDropdown, autoCompleteClasses]}
          onFocusOut={handleBlur}
          style={ulStyles}
        >
          {For(
            options,
            (item) => (
              <AutoCompleteTemplate item={item} onSelect={handleSelect} />
            ),
            { key: itemKey }
          )}
        </ul>
      ))}
    </form>
  );
}
