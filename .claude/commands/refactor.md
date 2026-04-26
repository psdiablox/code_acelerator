Review changed code for quality, reuse, and efficiency, then apply improvements.

## Arguments
$ARGUMENTS — optional: file or directory to review (e.g. "backend/src/routes/"). If empty, review git diff.

## Steps

1. **Identify scope**:
   - If $ARGUMENTS is set: review that file/directory
   - If empty: `git diff --name-only HEAD~1` to get recently changed files

2. **Read each file** and check for:
   - Duplicate logic that can be extracted into a shared utility
   - N+1 query patterns in database access
   - Missing error handling at system boundaries (user input, external APIs)
   - Overly complex functions (> 30 lines, > 3 nesting levels)
   - Slow loops or redundant computations
   - Hardcoded values that should be constants or env vars
   - Unused imports or dead code

3. **Apply improvements** only if:
   - The change is clearly better and not just stylistic preference
   - It doesn't change behavior (pure refactor)
   - It's within the scope of what was asked

4. **Do NOT**:
   - Add features not requested
   - Change test expectations to match broken code
   - Over-abstract (three similar lines is fine)
   - Add comments that just restate what the code does

5. **Report** what was changed and why.
