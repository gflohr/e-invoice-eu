# code-group

## Example

````
[% USE CodeGroup %]
[JavaScript]
```js
const config = {
	directory: '_site',
};

export default config;
````

[TypeScript]

```typescript
import { Config } from 'qgoda';

const config: Config = {
	directory: '_site',
};

export default config;
```
[% END %]

```

```
