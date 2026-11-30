module hello_addr::greeting {
    use std::signer;
    use std::string::{Self, String};

    const E_EMPTY_MESSAGE: u64 = 1;

    struct Greeting has key {
        message: String,
    }

    public entry fun set_greeting(account: &signer, message: String) acquires Greeting {
        let _ = (account, message);
        // TODO: Validate non-empty message, then move_to or borrow_global_mut<Greeting>
        abort 0
    }
}
