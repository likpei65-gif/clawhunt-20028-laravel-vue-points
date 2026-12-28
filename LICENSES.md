# Sources and licensing

## Sources

Every file in this package was written from scratch for this task:

- All source code (`workspace/`, `solution/`, `verifier/`, `scripts/`)
  is original synthetic code created for ClawHunt order #20028. It does
  not copy, adapt, or derive from any existing codebase, tutorial, or
  third-party snippet.
- All seed data (`workspace/database/seeders/seed.js`) is synthetic:
  invented names ("Alice Example" etc.), fictional `138000000xx` phone
  numbers, invented point balances and dates. No real users, orders,
  business data, credentials, tokens, or personal information.
- The directory layout (`app/Http/Controllers`, `app/Services`,
  `app/Models`, `database/migrations`, `database/seeders`, `routes`,
  `resources/js/components/*.vue`) follows the publicly documented
  Laravel + Vue project conventions; using the layout/naming does not
  incorporate any Laravel or Vue source code. No PHP framework code is
  included — executable logic is original Node.js standard-library code
  simulating the interface contracts (see README "Environment").
- No third-party libraries are used. Verifier, repro, start and runner
  use only the Node.js standard library (`fs`, `path`, `os`,
  `child_process`).

## License

The code and synthetic data in this package are provided for AI
training and evaluation use, including: running the task and verifier,
adapting or translating the task to other platforms or frameworks
(including a real Laravel/PHP port), creating derivative tasks and
reference solutions, and publishing the package as part of a task
dataset. No attribution is required for such use. The material is
provided "as is", without warranty of any kind.
