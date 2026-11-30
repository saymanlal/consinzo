module hello_addr::greeting {
    use std::signer;
    use std::string::{Self, String};

    const E_EMPTY_MESSAGE: u64 = 1;

    struct Greeting has key {
        message: String,
    }

    public entry fun set_greeting(account: &signer, message: String) acquires Greeting {
        assert!(string::length(&message) > 0, E_EMPTY_MESSAGE);
        let addr = signer::address_of(account);
        if (exists<Greeting>(addr)) {
            let greeting = borrow_global_mut<Greeting>(addr);
            greeting.message = message;
        } else {
            move_to(account, Greeting { message });
        }
    }
}
