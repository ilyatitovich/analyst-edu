List every employee who has a manager, together with that manager's name.

Join `employees` to itself:

- `e` = the employee
- `m` = the manager row (`e.manager_id = m.emp_id`)

Return columns:

- `emp_id` — the employee's id
- `employee_name` — `e.name`
- `manager_name` — `m.name`

Skip employees with no manager (`manager_id` IS NULL). Row order does not matter.
