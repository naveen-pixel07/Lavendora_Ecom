-- Drop any existing policies
DROP POLICY IF EXISTS "Allow insert for authenticated users" ON users;
DROP POLICY IF EXISTS "Allow users to view own profile" ON users;
DROP POLICY IF EXISTS "Allow users to update own profile" ON users;
DROP POLICY IF EXISTS "Allow users to insert own profile" ON users;

-- Enable RLS
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- Create a more permissive insert policy
CREATE POLICY "Allow authenticated users to insert profiles"
ON users FOR INSERT 
TO authenticated
WITH CHECK (true);  -- Allow any authenticated user to create profiles

-- Create a policy that allows users to view profiles
CREATE POLICY "Allow users to view profiles"
ON users FOR SELECT
TO authenticated
USING (true);  -- Allow viewing all profiles

-- Create a policy that allows users to update their own profile
CREATE POLICY "Allow users to update own profile"
ON users FOR UPDATE
TO authenticated
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

-- Create a policy that allows users to delete their own profile
CREATE POLICY "Allow users to delete own profile"
ON users FOR DELETE
TO authenticated
USING (auth.uid() = id);

-- Grant necessary permissions
GRANT ALL ON users TO authenticated; 