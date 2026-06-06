-- Create the orders table
CREATE TABLE orders (
    id SERIAL PRIMARY KEY,
    customer_name VARCHAR(255) NOT NULL,
    product_name VARCHAR(255) NOT NULL,
    status VARCHAR(50) CHECK (status IN ('pending', 'shipped', 'delivered')) NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create the function that broadcasts the change
CREATE OR REPLACE FUNCTION notify_order_change()
RETURNS trigger AS $$
DECLARE
    payload JSON;
BEGIN
    -- Handle DELETE operations (send the OLD record)
    IF TG_OP = 'DELETE' THEN
        payload = row_to_json(OLD);
    -- Handle INSERT and UPDATE operations (send the NEW record)
    ELSE
        payload = row_to_json(NEW);
    END IF;

    -- Broadcast the event on the 'order_changed' channel
    PERFORM pg_notify(
        'order_changed', 
        json_build_object(
            'operation', TG_OP, 
            'record', payload
        )::text
    );

    RETURN NULL; -- Return NULL because this is an AFTER trigger
END;
$$ LANGUAGE plpgsql;


CREATE OR REPLACE FUNCTION update_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;


CREATE TRIGGER update_orders_timestamp
BEFORE UPDATE ON orders
FOR EACH ROW
EXECUTE FUNCTION update_timestamp();

-- Attach the trigger to the table
CREATE TRIGGER order_change_trigger
AFTER INSERT OR UPDATE OR DELETE ON orders
FOR EACH ROW EXECUTE FUNCTION notify_order_change();

-- Insert some dummy data to start
INSERT INTO orders (customer_name, product_name, status) VALUES 
('Alice Smith', 'Mechanical Keyboard', 'pending'),
('Bob Jones', 'Wireless Mouse', 'shipped');